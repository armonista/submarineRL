# Learn reinforcement learning with Abyss Relay

Start by playing Sunlit Shelf yourself. Try to predict each outcome before you let the AI move. For each experiment keep four notes. Write your prediction, what you changed, what happened and one explanation you can test. Work through the sections at your own pace.

## 1 · From a coin to a return

Your submarine moves one square each turn. A normal action earns −0.1. A wall costs 0.5 instead. A new coin earns +5, a collision −8 and a successful docking +20. These are alternatives. A coin pays once. The terminal reward replaces the movement cost.

A **reward** is the number you receive on one move. The **return** adds rewards over a sequence. To make distant rewards count less, multiply by a discount γ for each step into the future.

```text
G₀ = r₁ + γr₂ + γ²r₃ + …
```

Imagine two moves, an ordinary move and a coin. At γ = 0.96 their contribution is −0.1 + 0.96 × 5 = 4.7. The HUD adds rewards without discounting and displays 4.9. The lab comparison uses G. Both are meaningful, and they answer different questions.

**Test it.** Go to AI lab, choose Value iteration, set γ to zero in the experiment station and click Train & compare. Which of two ordinary moves wins? They tie. With no weight on the future, both are worth −0.1. Restore 0.96 and repeat. See `argmax` in `engine.js` for the tie rule.

## 2 · Markov processes and decisions

Imagine watching currents change while the submarine stays put. A Markov process describes how a state changes over time. Under a fixed pilot you can add rewards to that process. When you get to choose what to do, you have a Markov decision process, or MDP.

The Markov property says the next outcome depends on the present state and action without needing the rest of the history. What must we remember for that to work? Position alone fails. Revisit a coin tile and it matters whether the coin is already in your pocket. In Wreck Passage, two visits can also have opposite current directions.

Read `game`, `pack`, `unpack` and `step` in `engine.js`. A state stores one of 135 cells, a three-bit coin mask and a tide phase. There are up to 135 × 8 × 4 = 4,320 encoded states in a moving course. Some are unreachable. Actions are Right, Up, Down, Left and Hold.

```text
position = x + 15 × y
state = position + 135 × (coin mask + 8 × tide phase)
```

Sunlit Shelf starts at x = 1 and y = 4. State 61 is 1 + 15 × 4 with no coins and phase zero. Right takes you to 62. The three coin flags have values 1, 2 and 4 in reading order. Collecting the first changes state 17 to 152 at that cell. A second visit gives no new reward.

A move first tests the wall, then applies one current push using the present phase. The tide advances, then collision and collection are resolved. On moving courses the jellyfish follows a four-phase cycle. Landing on its next cell or swapping cells with it ends the dive. Waiting can be useful.

**Think about the move limit.** The game stops you after 96 moves. Training treats that as a truncation and still uses the value of the next state. Only docking and collisions terminate the underlying task. To optimise exactly for an oxygen deadline you would add remaining moves to the state and use zero future value at expiry. That is a different MDP.

## 3 · The Bellman equation

A **policy** chooses an action. V(s) is expected return from a state under a specified policy. Q(s,a) is the expected return if you take action a now and then follow that policy. The optimal version assumes you make the best choices afterward. The Bellman optimality equation breaks the long-term question into one move and the remaining problem.

```text
Q*(s,a) = E[ r + γ max_b Q*(s′,b) | s,a ]
V*(s)   = max_a Q*(s,a)
```

The star means optimal. The expectation averages possible outcomes. This game has exactly one next outcome per state and action. The maximum compares all five next actions. At a terminal state the future term is zero.

**Use the lab.** On Sunlit Shelf select Q-learning and train with zero moves. All estimates start at zero. At state 61 click Right in Action values. The target is −0.1. With practice step size 0.24 the example update gives −0.024. Slide α to 1. It becomes −0.1. You just changed how quickly an estimate would learn. The practice slider leaves the stored model untouched.

## 4 · Model-free Q-learning

An agent tries an action, sees a reward and a next state, then corrects the value it expected. It can learn without storing a separate predictor of transitions. Read `learner.advance`, `observe` and `update`.

```text
target = r + γ max_b Q(s′,b)
TD error = target − Q(s,a)
Q(s,a) ← Q(s,a) + α × TD error
```

Suppose current Q is 12, a coin pays 5 and the largest next estimate is 10. At γ = 0.96 the target is 14.6. The temporal-difference error is +2.6. With α = 0.24 the new value is 12.624. If you crash instead, the target is −8 and the updated value is 7.2. It may take repeated bad experiences to correct a high expectation.

Write this from memory in Python. Then add a test for a terminal transition.

```python
def learn(old, reward, next_values, gamma=0.96, alpha=0.24):
    future = 0 if next_values is None else max(next_values)
    return old + alpha * (reward + gamma * future - old)

assert abs(learn(12, 5, [10, 6, 7]) - 12.624) < 1e-9
assert abs(learn(12, -8, None) - 7.2) < 1e-9
```

During training the pilot explores with probability ε = 0.06 + 0.94 × exp(−moves / 17000). Otherwise it chooses a maximum, breaking ties randomly. The learning target always looks at a greedy next choice. This difference makes the algorithm off-policy. During a recorded run, all learned weights are frozen and ties go to the first action. The inspector can look ahead using the game rules for teaching. The learner sees only moves it actually tried.

Read [Berkeley’s model-free learning notes](https://inst.eecs.berkeley.edu/~cs188/textbook/rl/mfl.html) and find the same target in the code.

## 5 · Known models and learned models

In RL a **model of the environment** predicts the next state and reward. A neural network estimating Q does a different job. Model-free can still involve a very large neural network.

**Value iteration** has access to the complete game rules. In `solve` it tries all actions from each valid decision state and uses the previous sweep's V to compute every new Q. It updates V after the sweep. It stops when the largest value change is below 0.00000001 or after 1,000 sweeps. See [Berkeley’s value iteration notes](https://inst.eecs.berkeley.edu/~cs188/textbook/mdp/value-iteration.html).

**Dyna-Q** starts like Q-learning. It also records `(s, a) → (reward, next state, terminal)` for observed pairs. On each move it randomly samples ten known pairs by default and makes ten more Q updates from this learned model. It combines direct learning and model-based planning. A last-outcome model is adequate for these deterministic transitions. For random currents, storing only the last outcome could be misleading. Compare the design with [Sutton and Barto, chapter 8](https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf#page=212).

**Controlled experiment.** Choose 25,000 moves, seed 17, γ = 0.96 and zero planning steps. Train and compare. Both tabular learners should agree. Change only planning to 10. Look at the real and simulated updates under the table. A budget of 25,000 real moves now gives Dyna-Q 275,000 updates. It uses the same number of game interactions and more computation.

## 6 · What the measurements show

The following values come from `results.json`. Each row uses three layouts and five training seeds, for 15 deterministic greedy evaluations per method. We reuse training courses and starting cells. More training budgets on the same seed continue the same learner.

| Real training moves | Q-learning docks | Dyna-Q docks | Q mean G | Dyna mean G |
|---:|---:|---:|---:|---:|
| 2,000 | 0/15 | 0/15 | −0.4379 | −1.2531 |
| 10,000 | 0/15 | 0/15 | 2.2111 | 2.1056 |
| 25,000 | 5/15 | 13/15 | 7.1656 | 11.5257 |
| 50,000 | 15/15 | 15/15 | 12.6320 | 12.6869 |
| 100,000 | 15/15 | 15/15 | 12.7415 | 12.7129 |

Planning helped the agent reach the dock more often at 25,000 interactions. At higher budgets both methods finished every tested start. There is still variation in the routes. With seed 17 and 50,000 moves, Q-learning docks in 31 moves on Sunlit Shelf while Dyna-Q takes 41. Switch between their pilots and inspect where they first disagree. A high finish rate says little about efficiency once everyone finishes.

**Next question.** Can you get the same result with fewer total updates? Set Q-learning to 100,000 moves. Compare it with Dyna-Q at 10,000 moves and nine planning updates. The latter requires changing the planning count in a copy of `benchmark.cjs`. Report both sample efficiency and computation. Do not treat the 15 evaluations as evidence of generalisation to new maps.

## 7 · Deep Q-learning from scratch

A table stores five separate action values for every state. A deep Q-network learns a shared function instead. Here it receives a vector identifying the cell, the coin mask and the phase. Each group uses a one-hot vector, meaning a single 1 identifies the active category. The resulting input has 144 entries on the first course and 147 on the others. Two dense layers of 64 and 48 units apply ReLU, which replaces negative values with zero. Five linear outputs estimate Q.

Read `train_dqn.py` from the function `forward` down. Training stores observed moves in a replay buffer with room for 30,000, then samples batches of 64 after warm-up. The newer network selects the next action. A lagging copy estimates its value. This is Double DQN.

```text
a′ = argmax_b Q_online(s′,b)
target = r + γ Q_frozen(s′,a′)     for nonterminal moves
target = r                         for a terminal move
```

The Huber loss uses a quadratic penalty for small errors and a linear one for large errors. Its derivative here is the prediction error clipped to [−1, 1]. Only the selected output gets that direct gradient. Backpropagation sends it through the network. Adam changes the parameters. The target network is copied every 250 optimiser updates. Experience replay reuses actual samples. Dyna-Q can ask its learned model to predict a stored pair. In this deterministic environment their stored information can look similar.

The initial vanilla DQN attempt timed out on all three default starts after 100,000 training moves per course. The shipped version trains for 120,000 moves per course and uses varied starting positions, including partial coin sets, shorter early rollouts and the Double DQN target. These changes occurred together. We cannot credit a single change without an ablation, a test that removes one component at a time.

At seed 17 the saved networks docked in 31, 30 and 34 moves. These match the known-model planner’s recorded lengths on the default starts. The neural networks trained separately on each course. This is neither a test of learning a new layout nor pixel-based Atari performance. The original [Atari DQN paper](https://arxiv.org/abs/1312.5602) uses visual observations. Compare the target in [Double DQN](https://arxiv.org/abs/1509.06461) with the implementation here.

## 8 · Turn this into your own research project

1. Recreate the Bellman update in a blank file. Explain what the code would get wrong if it bootstrapped after a crash.
2. Add a moving course with the same dimensions in a separate copy. Use a random policy and the known planner to check it. Measure the return for an existing network before retraining. The input has no map of walls, so failure is informative.
3. Implement an ablation. Keep the same budget, seeds, network and start distribution. Change only whether the target uses Double DQN or a simple maximum. Report results on the full set, including timeouts.
4. For a more difficult extension, draw a clean game observation, resize it, stack recent frames and train a convolutional Q-network. Ensure the camera can see coin progress and motion. Remove the lab, suggested action and reward text from its observation. Compare with the structured-state agent under the same budget.
5. If you add the physical controller, log the delay from a button event to the next displayed frame. Distinguish computer input latency from the physical motion of a submarine. The present electronic connection concerns buttons and LED feedback.

A useful interview demonstration is to play a failed run, predict a single action value, trace the actual update and show one controlled experiment. Keep a record of what you implemented yourself, what you changed and what remains uncertain.
