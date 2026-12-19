"""Train a DQN on the same transition function as the game. First run node export.cjs."""
import os
for var in ('OMP_NUM_THREADS', 'MKL_NUM_THREADS', 'OPENBLAS_NUM_THREADS'):
    os.environ[var] = '1'
import json
import sys
from pathlib import Path

import numpy as np


def train(world, steps=100000, seed=17, gamma=0.96):
    """Double DQN, two hidden layers, Huber loss, replay and a lagged target network."""
    rng = np.random.default_rng(seed)
    table = world['table']
    n, period = world['n'], world['period']
    # One exact state per row. No rewards, distance-to-go or planner hints in the observation.
    features = np.zeros((len(table), n + 8 + period), dtype=np.float32)
    for s in range(len(table)):
        features[s, [s % n, n + (s // n) % 8, n + 8 + s // (8*n)]] = 1
    weights = []
    for a, b in [(features.shape[1], 64), (64, 48), (48, 5)]:
        weights += [rng.normal(0, np.sqrt(2 / a), (a, b)).astype('f'), np.zeros(b, 'f')]
    frozen = [p.copy() for p in weights]
    m = [np.zeros_like(p) for p in weights]
    v = [np.zeros_like(p) for p in weights]

    def forward(x, params):
        w1, b1, w2, b2, w3, b3 = params
        h1 = np.maximum(0, x @ w1 + b1)
        h2 = np.maximum(0, h1 @ w2 + b2)
        return h2 @ w3 + b3, h2, h1

    resets = world['resets']
    size, batch = 40000, 64
    memory = np.zeros((size, 5), dtype='f')
    history = []
    s, age, updates, wins = world['start'], 0, 0, 0
    for t in range(1, steps + 1):
        epsilon = 0.06 + 0.94 * np.exp(-t / 20000)
        a = rng.integers(5) if rng.random() < epsilon else forward(features[s], weights)[0].argmax()
        ns, reward, done = table[s][a]
        memory[(t - 1) % size] = s, a, reward, ns, done
        age += 1
        wins += reward == 20
        s = ns
        if done or age == world['limit'] or (age==24 and t < steps*.70):
            # Exploring starts teach the agent about late-game states early on.
            # Truncations still bootstrap. Only actual terminal transitions end a target.
            s, age = world['start'], 0
            if rng.random() < (.85 if t < steps*.7 else .2):
                s = resets[rng.integers(len(resets))]
        if t >= 1000 and t % 4 == 0:
            updates += 1
            sample = memory[rng.integers(0, min(t, size), batch)]
            x = features[sample[:, 0].astype(int)]
            next_x = features[sample[:, 3].astype(int)]
            greedy = forward(next_x,weights)[0].argmax(1)
            goal = sample[:, 2] + gamma * (1 - sample[:, 4]) * forward(next_x, frozen)[0][np.arange(batch),greedy]
            pred, h2, h1 = forward(x, weights)
            choice = np.arange(batch), sample[:, 1].astype(int)
            # Only the chosen action gets a direct loss. No gradient through the target.
            g = np.zeros_like(pred)
            g[choice] = np.clip(pred[choice] - goal, -1, 1) / batch
            d2 = (g @ weights[4].T) * (h2 > 0)
            d1 = (d2 @ weights[2].T) * (h1 > 0)
            gradients = [x.T @ d1, d1.sum(0), h1.T @ d2, d2.sum(0), h2.T @ g, g.sum(0)]
            lr = np.float32(0.0008 * np.sqrt(1-0.999**updates)/(1-0.9**updates))
            for k, grad in enumerate(gradients):
                m[k] *= .9
                m[k] += .1 * grad
                v[k] *= .999
                v[k] += .001 * grad**2
                weights[k] -= lr * m[k] / (np.sqrt(v[k]) + 1e-8)
            if updates % 250 == 0:
                frozen = [p.copy() for p in weights]
        if t % 5000 == 0 or t == steps:
            # Diagnostic rollout. Never store these evaluation transitions in replay.
            current = world['start']
            for i in range(1, world['limit']+1):
                action = forward(features[current], weights)[0].argmax()
                current, rew, terminal = table[current][action]
                if terminal:
                    break
            history.append([t, wins, i, 'dock' if rew == 20 else 'hit' if terminal else 'timeout'])
    layers = [{'w': [round(float(x), 7) for x in w.flat], 'b': [round(float(x), 7) for x in b]}
              for w, b in zip(weights[::2], weights[1::2])]
    return dict(seed=seed, steps=steps, gamma=gamma, layers=layers, updates=updates, history=history)


if __name__ == '__main__':
    worlds = json.loads(Path('worlds.json').read_text())
    steps = int(sys.argv[1]) if len(sys.argv) > 1 else 100000
    seed = int(sys.argv[2]) if len(sys.argv) > 2 else 17
    out = []
    for i, world in enumerate(worlds):
        result = train(world, steps, seed)
        out.append(result)
        print('course', i+1, result['history'], flush=True)
    Path('checkpoints.json').write_text(json.dumps(out, separators=(',', ':')))
