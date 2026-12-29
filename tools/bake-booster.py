"""Bake simulated Booster locomotion to a small offline animation clip.
No Python or model code from the upstream repos is executed.
"""

# Uses the robot configurations and policy format in Booster Robotics'
# booster_deploy (Apache-2.0). See docs/第三方许可.txt for attribution.
import os, pathlib, ast, re, zipfile, json, base64, argparse, urllib.request
from xml.etree import ElementTree as ET

os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
import numpy as np
import trimesh
import mujoco as mj
from scipy.spatial.transform import Rotation as Rot

base = pathlib.Path(__file__).resolve().parents[1] / ".qa" / "booster"
assets = base / "booster_assets"
deploy = base / "booster_deploy"


def cfg(file, name):
    text = file.read_text("utf-8")
    return ast.literal_eval(
        re.search(r"\b" + name + r"\s*(?::[^=]+)?=\s*(\[[^\]]*\])", text, flags=re.S)[1]
    )


class Sim:
    def __init__(self, name):
        self.name = name
        self.k1 = name == "K1"
        self.xml = assets / "robots" / ("K1/K1_22dof.xml" if self.k1 else "T2/T2_31dof/T2_31dof.xml")
        self.m = mj.MjModel.from_xml_path(str(self.xml))
        self.m.opt.timestep = 0.002
        self.names = [self.m.joint(i).name for i in range(1, self.m.njnt)]
        self.n = len(self.names)
        src = deploy / "tasks/locomotion/robots" / name.lower()
        conf = src / "__init__.py"
        rob = deploy / "booster_deploy/robots" / (name.lower() + ".py")
        assert cfg(rob, "joint_names") == self.names
        self.index = [self.names.index(n) for n in cfg(conf, "policy_joint_names")]
        self.neutral = np.array(cfg(conf, "default_joint_pos"))
        self.kp = np.array(cfg(conf, "joint_stiffness"))
        self.kd = np.array(cfg(conf, "joint_damping"))
        self.limit = np.array(cfg(conf if self.k1 else rob, "effort_limit"))
        self.scale = (
            0.25 if self.k1 else np.array(cfg(src.parent.parent / "locomotion.py", "action_scale"))
        )
        with zipfile.ZipFile(src / "models" / (name.lower() + "_walk.pt")) as model:
            prefix = model.namelist()[0].split("/")[0] + "/data/"
            data = [np.frombuffer(model.read(prefix + str(i)), "<f4") for i in range(8)]
            self.net = [(w.reshape(len(b), -1), b) for w, b in zip(data[::2], data[1::2])]
        print(
            name,
            self.names[:2],
            self.n,
            self.m.nu,
            [(w.shape, b.shape) for w, b in self.net],
            flush=True,
        )

    def sample(self, command, count=320):
        m = self.m
        k1 = self.k1
        d = mj.MjData(m)
        d.qpos[2] = 0.6 if k1 else 1.05
        d.qpos[7:] = self.neutral
        mj.mj_forward(m, d)
        history = None
        target = self.neutral.copy()
        act = np.zeros(len(self.index), dtype=np.float32)
        q = np.zeros((count, len(d.qpos)))
        obs_index = self.index
        heading = 0
        for i in range(count):
            vel = d.qvel[6:]
            pos = d.qpos[7:]
            forward = Rot.from_quat(d.qpos[[4, 5, 6, 3]])
            gravity = forward.inv().apply([0, 0, -1])
            cmd = np.array(command) * np.clip((i - 60) / 38, 0, 1)
            obs = np.concatenate(
                (
                    d.qvel[3:6],
                    gravity,
                    cmd,
                    (pos - self.neutral)[obs_index],
                    vel[obs_index] * (0.1 if k1 else 1),
                    act,
                )
            )
            if not k1:
                yaw = forward.as_euler("xyz")[2]
                idle = np.linalg.norm(cmd) < 0.01
                if idle or i <= 98:
                    heading = yaw
                else:
                    heading += 0.02 * cmd[2]
                diff = heading - yaw
                obs = np.append(
                    obs, [np.clip(np.arctan2(np.sin(diff), np.cos(diff)), -0.5, 0.5), float(idle)]
                )
            obs = np.clip(obs, -100, 100).astype("f")
            if history is None:
                history = np.tile(obs, (10, 1))
            else:
                history[:-1] = history[1:]
                history[-1] = obs
            a = history.ravel()
            for layer, (w, b) in enumerate(self.net):
                a = w @ a + b
                if layer < 3:
                    a = np.where(a >= 0, a, np.expm1(np.minimum(a, 0)))
            lim = 100 if k1 else 10
            act = np.clip(a, -lim, lim)
            des = self.neutral.copy()
            des[obs_index] += self.scale * act
            if k1:
                des[self.names.index("right_elbow_pitch_joint")] -= 0.05
                target += 0.8 * (des - target)
            else:
                target = des
            for s in range(10):
                d.ctrl[:] = np.clip(self.kp * (target - pos) - self.kd * vel, -self.limit, self.limit)
                mj.mj_step(m, d)
            q[i] = d.qpos
        print(
            self.name,
            command,
            "xyz",
            np.round(q[-1, :3], 3),
            "minz",
            round(q[90:, 2].min(), 3),
            "avg speed",
            np.round((q[-1, :2] - q[130, :2]) / ((count - 131) * 0.02), 3),
            flush=True,
        )
        return q


REVISIONS = {
    "booster_assets": "12a97516f57469078707afb587a5f84c1cb110d1",
    "booster_deploy": "7bb1462e2ac742eba5c01659b815e2e99fbe617f",
}
DEMOS = {"K1": ("k1_fight_001", 96, 204), "T2": ("t2_dance", 72, 194)}
TARGET = base.parents[1] / "assets" / "booster.json"


def fetch():
    """Optional build-time import only. Never fetch models from the player."""

    def get(folder, rel):
        f = folder / rel
        if f.exists():
            return f
        if not f.resolve().is_relative_to(folder.resolve()):
            raise ValueError(rel)
        url = (
            "https://raw.githubusercontent.com/BoosterRobotics/"
            + folder.name
            + "/"
            + REVISIONS[folder.name]
            + "/"
            + rel
        )
        with urllib.request.urlopen(url, timeout=90) as response:
            data = response.read()
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(data)
        return f

    for f in ("robots/K1/K1_22dof.xml", "robots/T2/T2_31dof/T2_31dof.xml"):
        xml = get(assets, f)
        for mesh in ET.parse(xml).iter("mesh"):
            get(assets, str(pathlib.PurePosixPath(f).parent / "meshes" / mesh.get("file")))
    get(deploy, "tasks/locomotion/locomotion.py")
    for name, (demo, *_) in DEMOS.items():
        n = name.lower()
        get(assets, f"motions/{name}/{demo}.csv")
        get(deploy, f"booster_deploy/robots/{n}.py")
        get(deploy, f"tasks/locomotion/robots/{n}/__init__.py")
        get(deploy, f"tasks/locomotion/robots/{n}/models/{n}_walk.pt")


def pack(v, factor=10000):
    data = np.rint(v * factor)
    assert np.isfinite(data).all() and np.abs(data).max() < 32768
    return base64.b64encode(data.astype("<i2").tobytes()).decode()


def visual(file):
    # Keep the component meshes and mechanical pivots. Reduce triangle counts
    # in each link's own coordinate frame, without changing body dimensions.
    t = trimesh.load_mesh(file)
    n = file.stem.lower()
    budget = 360
    if n == "trunk":
        budget = 2400
    elif "head_pitch" in n or n == "head_2":
        budget = 2050
    elif "logo" in n:
        budget = 900
    elif any(s in n for s in ("shank", "knee", "foot", "ankle_roll", "hand", "hip_yaw", "arm_4")):
        budget = 780
    elif "ankle" in n:
        budget = 128
    elif "waist_yaw" in n:
        budget = 630
    v = t.simplify_quadric_decimation(face_count=budget, aggression=6)
    v.update_faces(v.nondegenerate_faces())
    v.remove_unreferenced_vertices()
    assert len(v.faces) and len(v.vertices) < 65535
    pts = np.clip(v.vertices, t.bounds[0], t.bounds[1])
    return [file.stem, pack(pts), base64.b64encode(v.faces.astype("<u2").tobytes()).decode()]


def body(sim):
    xml = ET.parse(sim.xml)
    meshes = {p.get("name"): sim.xml.parent / "meshes" / p.get("file") for p in xml.iter("mesh")}
    bones = []

    def visit(b, parent):
        j = b.find("joint")
        if j is None:
            assert b.find("body") is None
            return

        def vec(tag, key, default="0 0 0"):
            return list(map(float, tag.get(key, default).split()))

        assert vec(j, "pos") == [0] * 3
        parts = []
        for geo in b.findall("geom"):
            if geo.get("group") == "1" or geo.get("class") == "visual":
                assert not (geo.get("pos") or geo.get("quat"))
                parts.append(visual(meshes[geo.get("mesh")]))
        i = len(bones)
        assert i == 0 or j.get("name") == sim.names[i - 1]
        q = vec(b, "quat", "1 0 0 0")
        bones.append(
            dict(
                name=b.get("name"),
                parent=parent,
                pos=vec(b, "pos") if i else [0] * 3,
                rotation=q[1:] + q[:1],
                axis=vec(j, "axis"),
                limit=vec(j, "range", "0 0"),
                parts=parts,
            )
        )
        for child in b.findall("body"):
            visit(child, i)

    visit(xml.find("worldbody/body"), -1)
    assert len(bones) == sim.n + 1
    print(
        sim.name, "triangles", sum(len(base64.b64decode(m[2])) // 6 for b in bones for m in b["parts"])
    )
    return bones


def relative(q, demo=False):
    # In-place root channels (height, tilt, residual heading, joint angles).
    # Reproduce the root trajectory of the two short sideline demonstrations.
    euler = np.unwrap(Rot.from_quat(q[:, [4, 5, 6, 3]]).as_euler("xyz"), axis=0)
    if demo:
        drift = q[:, :2] - q[0, :2]
        angle = euler[0, 2]
        c, s = np.cos(angle), np.sin(angle)
        drift = drift @ np.array([[c, -s], [s, c]])
        euler[:, 2] -= angle
    else:
        t = np.arange(len(q))
        euler[:, 2] -= np.polyval(np.polyfit(t[120:], euler[120:, 2], 1), t)
        drift = np.zeros((len(q), 2))
    return np.c_[q[:, 2], euler, q[:, 7:], drift]


def gait(q, name):
    y = relative(q)
    if name == "idle":
        return pack(y[-1:])
    # Match the pose and velocities on both sides of a seam with a bias
    # toward a single stride. Crossfade the residual over four samples.
    best = None
    for n in range(19, 92):
        dif = y[128:225] - y[128 + n : 225 + n]
        d = np.sum(dif * dif, axis=1)
        err = np.convolve(d, np.ones(5) / 5, mode="valid") + 0.00015 * n
        i = int(np.argmin(err))
        best = min(best or (np.inf,), (err[i], i + 128, n))
    _, start, n = best
    v = y[start : start + n].copy()
    v[:4] += (y[start + n : start + n + 4] - v[:4]) * np.linspace(0.8, 0.2, 4)[:, None]
    print(name, n, "frames at 50 Hz")
    return pack(v)


def model(name, cached):
    sim = Sim(name)
    demo, start, end = DEMOS[name]
    csv = assets / "motions" / name / (demo + ".csv")
    with csv.open(encoding="utf-8-sig") as f:
        # K1's MJCF prefixes both shoulder pitch joint names with "aa".
        header = f.readline().strip().split(",")[7:]
        assert [v.removeprefix("aa") for v in header] == [v.removeprefix("aa") for v in sim.names]
    q = np.loadtxt(csv, delimiter=",", skiprows=1)[start:end]
    q[:, 3:7] = q[:, [6, 3, 4, 5]]
    motions = {"demo": pack(relative(q, True))}
    for l, cmd in [
        ("walk", [0.77, 0, 0]),
        ("run", [1.59 if name == "K1" else 2.24, 0, 0]),
        ("step", [0, 0.3 if name == "K1" else 0.65, 0]),
        ("pivot", [0, 0, 1.42]),
        ("back", [-0.28 if name == "K1" else -0.55, 0, 0]),
        ("idle", [0, 0, 0]),
    ]:
        f = base / (name + l + ".npy")
        if cached and f.is_file():
            q = np.load(f, allow_pickle=False)
        else:
            q = sim.sample(cmd)
            np.save(f, q)
        assert q[120:, 2].min() > (0.43 if name == "K1" else 0.81)
        motions[l] = gait(q, l)
    return dict(bones=body(sim), motions=motions)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Bake the two Booster players (ordinary game builds already include them)."
    )
    parser.add_argument(
        "--fetch", action="store_true", help="Download the pinned upstream files into .qa/booster"
    )
    parser.add_argument("--cached", action="store_true", help="Reuse local policy rollouts")
    args = parser.parse_args()
    if args.fetch:
        fetch()
    data = {"source": REVISIONS, **{name: model(name, args.cached) for name in DEMOS}}
    result = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    TARGET.write_text(result, encoding="utf-8")
    print("Wrote", len(result), "bytes")
