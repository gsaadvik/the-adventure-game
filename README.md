# Alpine Drive

Double-click **index.html** to play in a browser with WebGL. Keep the files in this folder together. Both views work offline without a server, installation, or build step. Open **animation.html** for the original 2D loop, or switch with the **2D** and **3D** buttons.

## Getting started

Drive through the open lane beside each striped barrier. A straight run from the start will hit the first obstacle. Alternatively, hold **E** to step out and turn left toward the meadow. A knife and a gun are near the start, and a backpack lies a little behind them. Follow the direction to Pine Hollow for better gear. You can keep exploring the forest and other abandoned towns beyond the course.

| Control | What it does |
| --- | --- |
| W / S | Accelerate and brake or reverse. On foot, move forward or back. Enter water to swim. |
| A / D | Steer the car or turn on foot |
| Q | Boost for 1.45 seconds. S cancels the boost. Allow four seconds for recharge. |
| Hold E | Follow the prompt for 0.6 seconds to exit or enter the car, pick up a nearby item, or drink at a lake |
| Space | Collect a hidden gold win within 1.85 meters, on foot or in the car |
| Drag or arrow keys | Orbit and tilt the camera. While aiming, adjust the sight instead. |
| Scroll, pinch, or + / − | Zoom the outside camera |
| Home or Reset view | Restore the chase camera without restarting the run |
| V | Enter or leave the aiming view with an equipped weapon |
| J or tap the aimed view | Strike or shoot when the sight turns green |
| F | Switch between carried weapons |
| H | Eat one portion of raw meat from the base inventory |
| I | Open the 10-slot inventory to equip, use, move or drop an item |
| K | Remove equipped armor and keep it in inventory |
| P / T | Wear a collected backpack, then open its 30 storage slots |
| G | Open the garage to buy or select a car |
| C | Return to the route while driving, or to the parked car on foot |
| R | Restart the current course |
| Escape / M | Pause 3D or close the current menu / toggle sound |

In **2D**, Space pauses or resumes, ↑ and ↓ change the cruising speed, and M toggles sound.

## Exploring and surviving

Cyan gates in the field and paired turquoise lines along the road save a safe respawn point. Car crashes return you there, or to the start before your first checkpoint. On foot, solid objects block movement or let you slide along them. The local map shows the road, nearby checkpoints, lakes, depots, and parked car. Gold wins appear only at close range and are deliberately absent from the map.

Deer, hares, foxes, and boars roam the landscape. Wolves and bears chase nearby runners. A red exclamation mark signals danger. Run away, return to the car, or use a weapon. **Aim every weapon** with V, then use the arrows or drag to center the animal in the sight. Press J when its name and distance appear. The knife reaches 3.8 m, the Sun Blade 10 m, the gun 120 m, and the Nova rifle 200 m. The two rare weapons yield two portions. Walk over to the drop and hold E to take it.

Food and water gradually run down during play. Empty meters cause no damage to armor or hearts. Raw meat restores 45 hunger and up to four hearts. Field rations refill both meters. Drink from the bank or swim into the lake and hold E. A medkit restores all ten hearts. At zero hearts you respawn in the car.

Armor goes into inventory first. Press **I**, select the piece, and choose **Equip** to wear or swap it. Worn armor absorbs attack damage until it breaks. Leather absorbs 4 points, chain 7, iron 10, and diamond 20. Pine Hollow contains iron armor. Diamond is exceptionally rare in other towns and in forest loot. Choose **Take off** or press K to remove a piece. Moving equipped items into the backpack also unequips them. Use **Move to inventory** to bring an item back before using it.

## Racing, wins and saves

Cross a checkered finish in the car for **one win**. Replay the course for more. Each hidden gold pickup also grants one win when you press Space nearby. A finish refreshes that world's hidden wins for the next run. Resetting or revisiting alone cannot duplicate them.

| World | Wins needed | Reward |
| --- | ---: | --- |
| Alpine Lake | 2 | Amber Ridge |
| Amber Ridge | 8 | Frost Pass |
| Frost Pass | 16 | Rose Valley |
| Rose Valley | 32 | Dusk Pines |
| Dusk Pines | 64 | Complete all worlds |

The red coupe is free. The Azure Rally costs one win and is 30% faster. The Solar GT costs three wins and is 65% faster. Buying a car or entering a new world **for the first time** clears the current win balance. Reaching an unlock threshold permanently opens the next world. Use the top arrows to revisit worlds for free, keeping wins, cars, inventory, and backpack contents.

The game saves progress and possessions in this browser when local storage is available. Checkpoints, player position, and survival meters belong to a run. Reloading or switching views returns to the course start.

## Extending the game

- **drive.js** handles controls, motion, contacts, pickups and respawning. **camera.js** controls the external and aimed views.
- **levels.js** defines the routes and gates. **garage.js** defines vehicles, progression and saves.
- **renderer.js**, **world.js**, **coupe.js**, **towns.js** and **exploration.js** build the 3D scene. The terrain and player use the same triangular grid and town floor heights.
- **survival.js** contains the placeholder character. Advik can replace **createRunner** to customize the runner and swimming animations. **wildlife.js** defines species and behavior. **inventory.js** manages gear.
- **game.js**, **pixels.js**, **landscape.js** and **car.js** run the original 2D animation. **dashboard.js** and **style.css** serve both views.
