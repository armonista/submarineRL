# Abyss Relay

A small underwater arcade game and a reinforcement learning lab. Steer the yellow submarine, gather three coins and dock. Then let four different policies try the same course. The game, training code, benchmark and recorder use one deterministic transition function.

## Play

Open `Abyss-Relay.html` in a desktop browser. The game, checkpoints and artwork are included. No network, account, Python or Node.js is needed to play. Choose a course and press Play dive. The game waits for input. Hold down a movement key to keep going.

- WASD, arrow keys or the on-screen buttons steer. Space or Hold uses one turn. R restarts. P toggles the autopilot. Escape returns to the title.
- Select Race AI for a cyan opponent. Each of your moves advances its separate run one turn. It cannot take your coins. The first successful pilot to dock in fewer moves wins.
- A mine or jellyfish ends the run. The small pink dash is the jelly’s next cell. A current pushes one extra cell, even on Hold. On courses two and three it reverses every two turns.
- The AI lab keeps your current dive when you switch from Play. Click an action to inspect a possible update, Step to let the agent act, or drag the flight recorder back. A move from a past frame replaces the rest of the path. Save run exports JSON before you branch.
- Training parameters apply after Train & compare. Switching courses applies the displayed settings and resets the dive. Q-learning and Dyna-Q train locally. Double DQN uses a different, fixed neural checkpoint per map.

Read [the study guide](STUDY.md) for experiments, equations, limits and code reading order.

## Reproduce the results

Run these commands from the extracted project folder. They were tested with Node 26, Python 3.13 and NumPy 2.2.6. The first two commands need only Node.

```text
node tests.cjs
node benchmark.cjs rerun.json
```

The recorded `results.json` contains 150 tabular evaluation runs plus three known-model and three neural evaluations. We measured the same three course starts for five training seeds and five training budgets. See the guide for what that does and does not establish.

To retrain the three neural networks, install NumPy in a Python environment and work in a copy of this directory. Training replaces `checkpoints.json`. Rebuilding replaces the HTML file and creates a fresh ZIP. The training script reads the transition table as the simulator, querying only the selected action. The policy never receives the table as input.

```text
node export.cjs
python train_dqn.py 120000 17
node tests.cjs
node benchmark.cjs results.json
python build.py
```

Training can vary across software and hardware. The tests check the shipped checkpoint behaviour. If your retrained policy fails, inspect its history before changing a test. The browser reads the bundled checkpoint at page load. Rebuild after editing source files.

## Optional physical controller

This part is experimental. The included firmware targets an Arduino Uno with five momentary push buttons and its built-in LED. No motors or underwater equipment are required. The game works independently.

With the board disconnected, wire each button between its digital pin and GND using the [Arduino input pull-up pattern](https://docs.arduino.cc/built-in-examples/digital/InputPullupSerial/). Use D2 for right, D3 for up, D4 for down, D5 for left and D6 for hold. Upload `RelayDeck/RelayDeck.ino` to your board using the Arduino IDE. Close its serial monitor before connecting the browser.

Use a desktop browser supporting [Web Serial](https://developer.chrome.com/docs/capabilities/serial). If needed, run `python -m http.server 8000 --bind 127.0.0.1` in the project directory and visit [the local game](http://127.0.0.1:8000/Abyss-Relay.html). In Play or AI lab, open Controller, connect only your own programmed board, then close the dialog.

Each press sends `BTN,0` through `BTN,4` followed by a newline at 115200 baud. The game sends lines such as `HUD,1,2,1,1,COIN` containing course, x, y, collected count and event. The LED flashes briefly for movement, longer for a coin, collision or docking. The input parser was tested in software. The firmware has not been compiled or tested on a physical board here.

## Project map

| File | Purpose |
|---|---|
| `engine.js` | State encoding, transition rules, Q-learning, Dyna-Q, value iteration and network inference |
| `train_dqn.py`, `export.cjs` | Double DQN training and simulator export |
| `pilot.js`, `views.js`, `radio.js` | Controls, replay, experiments, teaching panel and optional serial bridge |
| `sonar.js`, `poster.js` | Original procedurally drawn sprites, title art, reefs and animation |
| `screen.html`, `lobby.html`, CSS files | Play, lab and title views |
| `build.py` | Combine the sources into one offline game and package the source |
| `tests.cjs`, `benchmark.cjs` | Reproducible checks and comparisons |

This is an original game inspired by the idea of a hands-on science fair exhibit. All measurements here come from simulation. The neural network uses structured game state. A camera-driven policy and a physical vehicle remain separate research challenges.
