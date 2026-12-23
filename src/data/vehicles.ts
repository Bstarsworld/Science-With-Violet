// Every world's Vehicle Dealership sells 10 rides made for that world: its first ride (in universe.ts)
// plus 9 more here. Some are seasonal: on sale only in their season (by the kid's own clock), and yours to
// keep after that. Each ride has a small number code so other kids online can see what you're driving.
import { BODIES, bodyById, type Vehicle } from './universe';
import type { Season } from './holidays';

export type Ride = Vehicle & { season?: Season };
type Row = [id: string, name: string, emoji: string, model: Vehicle['model'], c: string, c2: string, price: number, speed: number, what: string, season?: Season];

const EXTRA: Record<string, Row[]> = {
  earth: [
    ['e-car', 'Electric Car', '🚗', 'car', '#46c2ff', '#ffffff', 60, 2.2, 'Runs on batteries charged with electricity, so no smoke comes out the back.'],
    ['go-kart', 'Go-Kart', '🏎️', 'kart', '#ff3b3b', '#ffd23f', 40, 2.4, 'Low to the ground, so it corners fast. Racing karts can go over 100 km/h!'],
    ['scooter', 'City Scooter', '🛵', 'scooter', '#ff9ad0', '#ffffff', 30, 2.0, 'A little electric scooter for zipping between cities.'],
    ['monster-truck', 'Monster Truck', '🛻', 'monster', '#7bdc5a', '#1d1d1d', 90, 2.1, 'Giant tires spread the truck’s weight so it can roll over bumps.'],
    ['speedboat', 'Speedboat', '🚤', 'boat', '#ffffff', '#1f5fd6', 70, 2.5, 'Its pointy front slices through water. Floats because it pushes away lots of water (Archimedes!).'],
    ['hot-air-balloon', 'Hot Air Balloon', '🎈', 'balloon', '#ff5fa2', '#ffd23f', 80, 1.7, 'Hot air is lighter than cool air, so the balloon rises. The first people flew in one in 1783.'],
    ['bobsled', 'Bobsled', '🛷', 'bobsled', '#e8202a', '#ffffff', 45, 2.6, 'Only in winter! Bobsleds slide on ice at up to 150 km/h.', 'winter'],
    ['snow-cat', 'Snowcat', '❄️', 'crawler', '#ff7a1a', '#ffffff', 55, 1.9, 'Only in winter! Wide tracks keep it on top of deep snow.', 'winter'],
    ['beach-buggy', 'Beach Buggy', '🏖️', 'kart', '#ffd23f', '#46c2ff', 50, 2.3, 'Only in summer! Big soft tires float over sand.', 'summer'],
    ['biplane', 'Biplane', '🛩️', 'plane', '#ff3b3b', '#ffd23f', 120, 3.0, 'Two wings stacked up give lots of lift. The Wright brothers’ first airplane, in 1903, was a biplane. Fly it over the oceans to any continent!'],
    ['sailboat', 'Sailboat', '⛵', 'sailboat', '#ffffff', '#46c2ff', 65, 2.3, 'The wind pushes on the sail, so it needs no fuel at all. Sail it across the oceans to other continents!'],
    // (boats are sold at the harbors, not at the dealership)
    ['rowboat', 'Little Motorboat', '🛶', 'rowboat', '#c89a64', '#ff5fa2', 0, 1.8, 'Free for every scientist! Boats float because they push water out of the way, and the water pushes back.'],
    ['jet-ski', 'Jet Ski', '🌊', 'jetski', '#ff5fa2', '#ffd23f', 45, 2.9, 'It sucks in water and shoots it out the back. Pushing water backward pushes you forward: that’s Newton’s third law!'],
    ['fishing-boat', 'Fishing Boat', '🎣', 'fishboat', '#1f5fd6', '#ffffff', 40, 2.0, 'Has a net and room for 5 crates of fish. Sail to a fishing ground, then sell your catch at any harbor.'],
    ['explorer-yacht', 'Explorer Yacht', '🛥️', 'yacht', '#ffffff', '#46c2ff', 160, 3.1, 'A big, fast ship for ocean scientists, with radar and a deck on top. Great for sailing all the way around the world.'],
  ],
  mercury: [
    ['sun-shade-car', 'Sun Shade Car', '🚗', 'car', '#c0c0c0', '#ffd23f', 45, 2.0, 'Shiny paint bounces back Mercury’s fierce sunlight.'],
    ['crater-kart', 'Crater Kart', '🏎️', 'kart', '#ff7a1a', '#3a2a4a', 35, 2.3, 'Small and quick for zipping around crater rims.'],
    ['night-rover', 'Night Rover', '🌙', 'rover', '#3a2a6a', '#7fe8ff', 50, 2.1, 'Drives on the night side, where it gets colder than −170 °C.'],
    ['solar-ufo', 'Solar Saucer', '🛸', 'ufo', '#ffd23f', '#ff7a1a', 70, 2.4, 'Soaks up sunlight. Mercury gets about 7 times more than Earth!'],
    ['heat-hopper', 'Heat Hopper', '🦘', 'hopper', '#ff3b3b', '#ffd23f', 30, 2.2, 'Hops so its feet don’t touch the hot ground for long.'],
    ['iron-mech', 'Iron Walker', '🤖', 'mech', '#8a8a9a', '#ff7a1a', 85, 1.9, 'Mercury has a giant iron core, so this walker is made of iron too.'],
    ['dust-board', 'Dust Board', '🛹', 'board', '#ffb23f', '#ffffff', 35, 2.3, 'Hovers over the dusty plains.'],
    ['caloris-truck', 'Caloris Truck', '🛻', 'monster', '#c8652a', '#1d1d1d', 75, 2.0, 'Built for the Caloris Basin, a crater 1,550 km wide.'],
    ['orbit-scooter', 'Speedy Scooter', '🛵', 'scooter', '#46c2ff', '#ffffff', 25, 2.1, 'Mercury is the fastest planet around the Sun, and this is the fastest scooter on it.'],
  ],
  venus: [
    ['acid-boat', 'Cloud Boat', '⛵', 'boat', '#ffffff', '#d8ff6a', 50, 2.2, 'Sails on the thick air 50 km up, where it’s almost like Earth.'],
    ['sky-ufo', 'Sky Saucer', '🛸', 'ufo', '#d8ff6a', '#ffb23f', 70, 2.4, 'Floats on Venus’s thick air.'],
    ['puff-balloon', 'Puff Balloon', '🎈', 'balloon', '#ffd23f', '#ff7a1a', 45, 1.8, 'Real scientists have designed balloon probes to float in Venus’s clouds.'],
    ['cloud-scooter', 'Cloud Scooter', '🛵', 'scooter', '#ffb23f', '#ffffff', 30, 2.0, 'A breezy little scooter for the sky docks.'],
    ['venus-glider', 'Haze Glider', '🪂', 'glider', '#ffe680', '#ff7a1a', 55, 2.3, 'Rides Venus’s super-rotating winds, which circle the planet in just 4 days.'],
    ['backward-kart', 'Backwards Kart', '🏎️', 'kart', '#b07cff', '#ffd23f', 40, 2.3, 'Venus spins backwards, so this kart has its steering wheel in the back (just kidding!).'],
    ['sulfur-drone', 'Sulfur Drone', '🚁', 'drone', '#ffd23f', '#3a2a4a', 60, 2.3, 'Samples the yellow sulfur clouds.'],
    ['venera-rover', 'Venera Crawler', '🐛', 'crawler', '#c0c0c0', '#ff7a1a', 65, 1.9, 'Named for the Soviet Venera landers, the only ones to send pictures from Venus’s ground.'],
    ['sky-car', 'Sky Taxi', '🚕', 'car', '#ffd23f', '#1d1d1d', 55, 2.1, 'A floating taxi between cloud cities.'],
  ],
  moon: [
    ['moon-kart', 'Low-G Kart', '🏎️', 'kart', '#c0c0c0', '#46c2ff', 35, 2.3, 'On the Moon you weigh about 1/6 as much, so this kart catches big air!'],
    ['moon-hopper', 'Moon Hopper', '🦘', 'hopper', '#ffffff', '#46c2ff', 30, 2.3, 'Low gravity makes every hop huge.'],
    ['artemis-truck', 'Artemis Truck', '🛻', 'monster', '#ffffff', '#ff7a1a', 80, 2.0, 'For hauling gear on NASA’s Artemis missions.'],
    ['crater-mech', 'Crater Walker', '🤖', 'mech', '#c0c0c0', '#1f5fd6', 85, 1.9, 'Walks into dark craters near the south pole, where there is ice.'],
    ['regolith-board', 'Dust Board', '🛹', 'board', '#8a8a9a', '#ffffff', 35, 2.2, 'Moon dust (regolith) is sharp like tiny glass, so we hover over it.'],
    ['luna-ufo', 'Luna Saucer', '🛸', 'ufo', '#c0c0c0', '#7fe8ff', 70, 2.4, 'There’s no air to fly in, so it uses little rocket puffs.'],
    ['moon-scooter', 'Moon Scooter', '🛵', 'scooter', '#46c2ff', '#ffffff', 25, 2.0, 'Light enough for an astronaut to carry.'],
    ['tranquility-car', 'Tranquility Car', '🚙', 'car', '#ffffff', '#3a2a4a', 55, 2.1, 'A closed car with air inside, so you could drive without a spacesuit.'],
    ['moon-sled', 'Crater Sled', '🛷', 'sled', '#ffd23f', '#ffffff', 30, 2.2, 'Slides down crater walls.'],
  ],
  iss: [
    ['canadarm-mech', 'Robot Arm Rider', '🦾', 'mech', '#ffffff', '#ff3b3b', 80, 1.8, 'Like Canadarm2, the ISS robot arm that catches cargo ships.'],
    ['float-ufo', 'Float Pod', '🛸', 'ufo', '#ffffff', '#46c2ff', 60, 2.2, 'In orbit everything floats, so a pod is perfect.'],
    ['cargo-drone', 'Astrobee Drone', '🚁', 'drone', '#ffd23f', '#1d1d1d', 55, 2.2, 'Like Astrobee, the real cube robots that fly around inside the ISS.'],
    ['space-scooter', 'Zero-G Scooter', '🛵', 'scooter', '#ff9ad0', '#ffffff', 30, 2.0, 'Push off a wall and glide!'],
    ['solar-board', 'Solar Panel Board', '🛹', 'board', '#1f5fd6', '#ffd23f', 35, 2.2, 'The ISS solar arrays are as wide as a football field.'],
    ['module-car', 'Module Car', '🚃', 'car', '#ffffff', '#c0c0c0', 50, 2.0, 'Shaped like an ISS module.'],
    ['tether-glider', 'Tether Glider', '🪂', 'glider', '#ff7a1a', '#ffffff', 55, 2.2, 'Spacewalkers always stay tied on with tethers.'],
    ['dock-kart', 'Docking Kart', '🏎️', 'kart', '#46c2ff', '#ffffff', 40, 2.3, 'Practice lining up, like a spaceship docking.'],
    ['cupola-balloon', 'Cupola Bubble', '🫧', 'balloon', '#bfe8ff', '#ffffff', 45, 1.8, 'A see-through bubble, like the Cupola window.'],
  ],
  mars: [
    ['dust-buggy', 'Dust Buggy', '🏎️', 'kart', '#ff7a1a', '#ffffff', 40, 2.3, 'Kicks up red dust. Mars is red because its dust has rust in it!'],
    ['olympus-truck', 'Olympus Truck', '🛻', 'monster', '#c8501e', '#1d1d1d', 85, 2.0, 'Strong enough to climb Olympus Mons, the biggest volcano in the solar system.'],
    ['mars-heli', 'Mars Helicopter', '🚁', 'drone', '#c0c0c0', '#ffd23f', 70, 2.3, 'Like Ingenuity, the first helicopter to fly on another planet (2021).'],
    ['red-scooter', 'Red Scooter', '🛵', 'scooter', '#e8452c', '#ffffff', 30, 2.0, 'A zippy ride around Red Rock City.'],
    ['valles-glider', 'Canyon Glider', '🪂', 'glider', '#ffb23f', '#c8501e', 60, 2.3, 'Glide over Valles Marineris, a canyon as long as the USA is wide.'],
    ['mars-mech', 'Mars Walker', '🤖', 'mech', '#ffffff', '#ff7a1a', 90, 1.9, 'Steps over rocks that would stop wheels.'],
    ['habitat-car', 'Habitat Car', '🚙', 'car', '#ffffff', '#c8501e', 60, 2.1, 'A pressurized car, so you can take your helmet off inside.'],
    ['dune-board', 'Dune Board', '🛹', 'board', '#ffb48a', '#ffffff', 35, 2.3, 'Surf the dunes. Mars has dunes taller than buildings.'],
    ['polar-sled', 'Ice Cap Sled', '🛷', 'sled', '#ffffff', '#46c2ff', 35, 2.2, 'Mars has ice caps made of water ice and dry ice.'],
  ],
  phobos: [
    ['potato-kart', 'Potato Kart', '🥔', 'kart', '#c8a77a', '#6b3f1f', 30, 2.2, 'Phobos is shaped like a potato, so its kart is too!'],
    ['phobos-ufo', 'Tiny Saucer', '🛸', 'ufo', '#8a8a9a', '#ff7a1a', 55, 2.3, 'Gravity is so weak you could almost throw a ball into orbit.'],
    ['groove-board', 'Groove Board', '🛹', 'board', '#6b5a4a', '#ffd23f', 30, 2.2, 'Rides the long grooves across Phobos.'],
    ['stickney-truck', 'Stickney Truck', '🛻', 'monster', '#8a6a4a', '#1d1d1d', 70, 2.0, 'Explores Stickney, a crater almost half as wide as Phobos.'],
    ['moonlet-scooter', 'Moonlet Scooter', '🛵', 'scooter', '#ff9ad0', '#ffffff', 25, 2.0, 'Tiny ride for a tiny moon.'],
    ['phobos-mech', 'Grip Walker', '🤖', 'mech', '#c0c0c0', '#46c2ff', 75, 1.8, 'Grips the ground so it doesn’t float away.'],
    ['phobos-drone', 'Hover Drone', '🚁', 'drone', '#ffffff', '#ff5fa2', 50, 2.2, 'Barely needs to push to fly here.'],
    ['phobos-car', 'Orbit Car', '🚗', 'car', '#46c2ff', '#ffd23f', 45, 2.1, 'Phobos goes around Mars 3 times a day!'],
    ['dust-sled', 'Dust Sled', '🛷', 'sled', '#8a6a4a', '#ffffff', 25, 2.1, 'Slides on fine dust.'],
  ],
  ceres: [
    ['belt-kart', 'Belt Kart', '🏎️', 'kart', '#8a8a9a', '#46c2ff', 35, 2.3, 'Races between rocks in the asteroid belt.'],
    ['salt-sled', 'Salt Sled', '🛷', 'sled', '#ffffff', '#46c2ff', 30, 2.2, 'Slides over the bright salt spots in Occator crater.'],
    ['dawn-ufo', 'Dawn Saucer', '🛸', 'ufo', '#1f5fd6', '#ffd23f', 65, 2.4, 'Named for NASA’s Dawn spacecraft, which orbited Ceres.'],
    ['ceres-truck', 'Ice Hauler', '🛻', 'monster', '#46c2ff', '#1d1d1d', 75, 2.0, 'Ceres may have a salty ocean under its crust.'],
    ['rock-board', 'Rock Board', '🛹', 'board', '#c0c0c0', '#ff7a1a', 35, 2.2, 'Hovers over rocky ground.'],
    ['ahuna-mech', 'Ahuna Walker', '🤖', 'mech', '#c8a77a', '#46c2ff', 85, 1.9, 'Climbs Ahuna Mons, an ice volcano.'],
    ['ceres-scooter', 'Park Scooter', '🛵', 'scooter', '#ff5fa2', '#ffffff', 25, 2.0, 'Perfect for getting to Starland Park.'],
    ['ceres-drone', 'Survey Drone', '🚁', 'drone', '#ffd23f', '#1d1d1d', 55, 2.2, 'Maps craters from above.'],
    ['dwarf-car', 'Dwarf Car', '🚗', 'car', '#7bdc5a', '#ffffff', 45, 2.1, 'Ceres is a dwarf planet, so this car is extra small.'],
  ],
  comet: [
    ['comet-ufo', 'Coma Saucer', '🛸', 'ufo', '#bfe8ff', '#ffffff', 65, 2.4, 'Flies through the comet’s glowing cloud (the coma).'],
    ['harpoon-mech', 'Harpoon Walker', '🤖', 'mech', '#c0c0c0', '#ffd23f', 80, 1.8, 'Uses harpoons to hold on, like the Philae lander tried to.'],
    ['ice-board', 'Ice Board', '🛹', 'board', '#bfe8ff', '#1f5fd6', 35, 2.3, 'Glides on dusty comet ice.'],
    ['jet-scooter', 'Jet Scooter', '🛵', 'scooter', '#7fe8ff', '#ffffff', 30, 2.0, 'Gas jets shoot out of comets when the Sun warms them.'],
    ['rosetta-drone', 'Rosetta Drone', '🚁', 'drone', '#ffd23f', '#1d1d1d', 55, 2.2, 'Named for Rosetta, which followed this comet for two years.'],
    ['duck-kart', 'Rubber Duck Kart', '🦆', 'kart', '#ffd23f', '#ff7a1a', 35, 2.3, 'This comet is shaped like a rubber duck!'],
    ['tail-glider', 'Tail Glider', '🪂', 'glider', '#bfe8ff', '#b07cff', 55, 2.3, 'A comet’s tail always points away from the Sun.'],
    ['comet-car', 'Snowball Car', '🚗', 'car', '#ffffff', '#46c2ff', 45, 2.0, 'Comets are dirty snowballs from the edge of the solar system.'],
    ['comet-hopper', 'Comet Hopper', '🦘', 'hopper', '#bfe8ff', '#ff5fa2', 30, 2.2, 'One hop could almost leave the comet!'],
  ],
  jupiter: [
    ['storm-ufo', 'Storm Saucer', '🛸', 'ufo', '#e8a060', '#ffffff', 70, 2.4, 'Rides around the Great Red Spot, a storm bigger than Earth.'],
    ['gas-balloon', 'Gas Giant Balloon', '🎈', 'balloon', '#ff7a1a', '#ffffff', 55, 1.8, 'Jupiter is mostly hydrogen and helium, the same gases in party balloons.'],
    ['juno-drone', 'Juno Drone', '🚁', 'drone', '#c0c0c0', '#1f5fd6', 60, 2.3, 'Named for NASA’s Juno, orbiting Jupiter since 2016.'],
    ['band-board', 'Band Board', '🛹', 'board', '#ffb23f', '#ffffff', 40, 2.3, 'Surfs between Jupiter’s cloud stripes.'],
    ['sky-boat', 'Cloud Boat', '⛵', 'boat', '#ffffff', '#c8501e', 55, 2.2, 'Sails the cloud tops.'],
    ['heavy-mech', 'Heavy Walker', '🤖', 'mech', '#8a6a4a', '#ffd23f', 90, 1.8, 'Jupiter’s gravity is 2.5 times Earth’s, so it needs strong legs.'],
    ['spot-kart', 'Red Spot Kart', '🏎️', 'kart', '#e8452c', '#ffffff', 40, 2.3, 'Painted like the Great Red Spot.'],
    ['sky-scooter', 'Sky Scooter', '🛵', 'scooter', '#ffd23f', '#c8501e', 30, 2.0, 'A floating scooter for the Skyport.'],
    ['lightning-car', 'Lightning Car', '⚡', 'car', '#7fe8ff', '#1d1d1d', 60, 2.2, 'Jupiter has lightning storms much stronger than Earth’s.'],
  ],
  io: [
    ['lava-kart', 'Lava Kart', '🏎️', 'kart', '#ff3b3b', '#ffd23f', 40, 2.3, 'Heat-proof tires for the hottest moon.'],
    ['volcano-truck', 'Volcano Truck', '🛻', 'monster', '#ff7a1a', '#1d1d1d', 85, 2.0, 'Io has over 400 active volcanoes.'],
    ['sulfur-ufo', 'Sulfur Saucer', '🛸', 'ufo', '#ffd23f', '#ff7a1a', 70, 2.4, 'Flies over yellow sulfur fields.'],
    ['plume-glider', 'Plume Glider', '🪂', 'glider', '#ffd23f', '#ff3b3b', 55, 2.3, 'Volcano plumes on Io shoot 400 km high.'],
    ['io-mech', 'Magma Walker', '🤖', 'mech', '#3a2a2a', '#ff7a1a', 90, 1.8, 'Walks on cooled lava.'],
    ['io-scooter', 'Hot Scooter', '🛵', 'scooter', '#ff7a1a', '#ffffff', 30, 2.0, 'A quick scooter around Sulfur Springs.'],
    ['io-drone', 'Plume Drone', '🚁', 'drone', '#c0c0c0', '#ff3b3b', 60, 2.2, 'Samples volcano gas.'],
    ['io-car', 'Ash Car', '🚗', 'car', '#3a2a2a', '#ffd23f', 50, 2.1, 'Sealed tight against volcanic ash.'],
    ['io-hopper', 'Hot Foot Hopper', '🦘', 'hopper', '#ffd23f', '#ff3b3b', 30, 2.2, 'Don’t touch the ground for long!'],
  ],
  europa: [
    ['ice-kart', 'Ice Kart', '🏎️', 'kart', '#bfe8ff', '#1f5fd6', 40, 2.3, 'Spiky tires for Europa’s smooth ice.'],
    ['ocean-boat', 'Ocean Boat', '🚤', 'boat', '#1f5fd6', '#ffffff', 60, 2.4, 'Europa’s hidden ocean may hold twice as much water as Earth’s.'],
    ['crack-sled', 'Crack Sled', '🛷', 'sled', '#bfe8ff', '#ff7a1a', 30, 2.2, 'Slides along the long brown cracks in the ice.'],
    ['clipper-drone', 'Clipper Drone', '🚁', 'drone', '#c0c0c0', '#ffd23f', 65, 2.3, 'Named for NASA’s Europa Clipper, launched in 2024.'],
    ['europa-ufo', 'Frost Saucer', '🛸', 'ufo', '#bfe8ff', '#ffffff', 70, 2.4, 'Glows icy blue.'],
    ['europa-mech', 'Ice Walker', '🤖', 'mech', '#ffffff', '#46c2ff', 85, 1.8, 'Crampons on its feet grip the ice.'],
    ['europa-board', 'Glide Board', '🛹', 'board', '#7fe8ff', '#ffffff', 35, 2.3, 'Ice is so smooth here you barely need to push.'],
    ['europa-scooter', 'Dock Scooter', '🛵', 'scooter', '#46c2ff', '#ffffff', 25, 2.0, 'Gets you around Ice Dock.'],
    ['europa-car', 'Snow Globe Car', '🚗', 'car', '#ffffff', '#1f5fd6', 50, 2.1, 'A see-through bubble car to watch Jupiter in the sky.'],
  ],
  ganymede: [
    ['magnet-kart', 'Magnet Kart', '🏎️', 'kart', '#b07cff', '#ffd23f', 40, 2.3, 'Ganymede is the only moon with its own magnetic field.'],
    ['aurora-ufo', 'Aurora Saucer', '🛸', 'ufo', '#7bdc5a', '#b07cff', 70, 2.4, 'Ganymede has glowing auroras, like Earth’s northern lights.'],
    ['giant-truck', 'Giant Truck', '🛻', 'monster', '#8a8a9a', '#b07cff', 80, 2.0, 'Ganymede is the biggest moon, even bigger than Mercury.'],
    ['ganymede-mech', 'Compass Walker', '🤖', 'mech', '#c0c0c0', '#ff3b3b', 85, 1.8, 'Its compass works here, thanks to the magnetic field.'],
    ['ganymede-sled', 'Groove Sled', '🛷', 'sled', '#c8a77a', '#ffffff', 30, 2.2, 'Slides down Ganymede’s long grooves.'],
    ['juice-drone', 'JUICE Drone', '🚁', 'drone', '#ffd23f', '#1f5fd6', 60, 2.2, 'Named for ESA’s JUICE mission, on its way to Ganymede.'],
    ['ganymede-scooter', 'Spark Scooter', '🛵', 'scooter', '#b07cff', '#ffffff', 30, 2.0, 'Little sparks fly off its wheels.'],
    ['ganymede-car', 'Field Car', '🚗', 'car', '#1f5fd6', '#ffd23f', 50, 2.1, 'A car that rides magnetic field lines (in our imagination!).'],
    ['ganymede-glider', 'Aurora Glider', '🪂', 'glider', '#7bdc5a', '#ffffff', 55, 2.3, 'Glides under the auroras.'],
  ],
  saturn: [
    ['ring-kart', 'Ring Kart', '🏎️', 'kart', '#ffe680', '#c8a77a', 40, 2.3, 'Saturn’s rings are made of billions of chunks of ice and rock.'],
    ['saturn-ufo', 'Ring Saucer', '🛸', 'ufo', '#ffe680', '#ffffff', 70, 2.4, 'A saucer with its own little ring, just like Saturn.'],
    ['cassini-drone', 'Cassini Drone', '🚁', 'drone', '#ffd23f', '#1d1d1d', 65, 2.3, 'Named for Cassini, which studied Saturn for 13 years.'],
    ['saturn-balloon', 'Float Balloon', '🎈', 'balloon', '#ffe680', '#ff9ad0', 55, 1.8, 'Saturn is so light it would float in a giant bathtub!'],
    ['hexagon-board', 'Hexagon Board', '🛹', 'board', '#7fe8ff', '#ffe680', 40, 2.3, 'Saturn has a six-sided storm at its north pole.'],
    ['saturn-boat', 'Sky Sailer', '⛵', 'boat', '#ffffff', '#c8a77a', 55, 2.2, 'Sails the golden cloud tops.'],
    ['saturn-scooter', 'Station Scooter', '🛵', 'scooter', '#ffe680', '#ffffff', 30, 2.0, 'Zips around Ring View Station.'],
    ['saturn-car', 'Ringside Car', '🚗', 'car', '#c8a77a', '#ffffff', 55, 2.1, 'Comfy seats for watching the rings.'],
    ['saturn-mech', 'Ring Walker', '🤖', 'mech', '#c0c0c0', '#ffe680', 85, 1.8, 'Hops from ring chunk to ring chunk.'],
  ],
  titan: [
    ['methane-boat', 'Methane Boat', '🚤', 'boat', '#ffb23f', '#1d1d1d', 60, 2.3, 'Titan has real lakes, but they’re liquid methane, not water.'],
    ['titan-balloon', 'Haze Balloon', '🎈', 'balloon', '#ffb23f', '#ffffff', 55, 1.9, 'Titan’s air is thicker than Earth’s, great for balloons.'],
    ['huygens-ufo', 'Huygens Saucer', '🛸', 'ufo', '#c0c0c0', '#ffb23f', 70, 2.3, 'Named for Huygens, the probe that landed on Titan in 2005.'],
    ['titan-kart', 'Dune Kart', '🏎️', 'kart', '#c8652a', '#ffd23f', 40, 2.3, 'Titan has dunes made of plastic-like grains.'],
    ['titan-glider', 'Wing Suit', '🪂', 'glider', '#ff7a1a', '#ffffff', 50, 2.3, 'With thick air and low gravity, people could fly with wings here!'],
    ['titan-truck', 'Shore Truck', '🛻', 'monster', '#8a6a4a', '#ffb23f', 80, 2.0, 'Drives along methane lake shores.'],
    ['titan-mech', 'Kraken Walker', '🤖', 'mech', '#c0c0c0', '#46c2ff', 85, 1.8, 'Wades into Kraken Mare, Titan’s biggest sea.'],
    ['titan-scooter', 'Fog Scooter', '🛵', 'scooter', '#ffd23f', '#ffffff', 30, 2.0, 'Headlights for the orange fog.'],
    ['titan-car', 'Harbor Car', '🚗', 'car', '#ffb23f', '#3a2a4a', 50, 2.1, 'Heated seats: Titan is about −180 °C.'],
  ],
  enceladus: [
    ['geyser-ufo', 'Geyser Saucer', '🛸', 'ufo', '#ffffff', '#7fe8ff', 65, 2.4, 'Flies through the icy spray of the geysers.'],
    ['tiger-sled', 'Tiger Stripe Sled', '🛷', 'sled', '#ffffff', '#ff7a1a', 30, 2.2, 'The geyser cracks are called tiger stripes.'],
    ['enceladus-board', 'Snow Board', '🏂', 'board', '#ffffff', '#46c2ff', 35, 2.3, 'Enceladus is the shiniest world in the solar system: fresh snow everywhere.'],
    ['enceladus-kart', 'Frost Kart', '🏎️', 'kart', '#bfe8ff', '#ffffff', 40, 2.3, 'Snow tires for the brightest moon.'],
    ['spray-drone', 'Spray Drone', '🚁', 'drone', '#c0c0c0', '#7fe8ff', 55, 2.2, 'Catches geyser water to look for signs of life.'],
    ['enceladus-mech', 'Snow Walker', '🤖', 'mech', '#ffffff', '#ff9ad0', 80, 1.8, 'Big snowshoe feet.'],
    ['enceladus-car', 'Garden Car', '🚗', 'car', '#7bdc5a', '#ffffff', 50, 2.1, 'Drives through Geyser Gardens.'],
    ['enceladus-scooter', 'Puff Scooter', '🛵', 'scooter', '#7fe8ff', '#ffffff', 25, 2.0, 'Tiny and light.'],
    ['enceladus-balloon', 'Steam Balloon', '🎈', 'balloon', '#ffffff', '#46c2ff', 50, 1.8, 'Rides the rising geyser steam.'],
  ],
  uranus: [
    ['tilt-kart', 'Tilt Kart', '🏎️', 'kart', '#7fe8ff', '#ffffff', 40, 2.3, 'Uranus spins on its side, so this kart leans!'],
    ['ice-giant-ufo', 'Ice Giant Saucer', '🛸', 'ufo', '#7fe8ff', '#1f5fd6', 70, 2.4, 'Uranus is an ice giant, full of water, ammonia and methane ices.'],
    ['uranus-balloon', 'Blue Balloon', '🎈', 'balloon', '#7fe8ff', '#ffffff', 55, 1.8, 'Methane in the air makes Uranus look blue-green.'],
    ['uranus-board', 'Side Board', '🛹', 'board', '#46c2ff', '#ffd23f', 40, 2.3, 'A sideways hoverboard for a sideways planet.'],
    ['uranus-drone', 'Voyager Drone', '🚁', 'drone', '#c0c0c0', '#7fe8ff', 60, 2.2, 'Voyager 2 is the only spacecraft that has visited Uranus (1986).'],
    ['uranus-boat', 'Cloud Skiff', '⛵', 'boat', '#ffffff', '#7fe8ff', 55, 2.2, 'Sails the cold cloud tops.'],
    ['uranus-scooter', 'Tilt Scooter', '🛵', 'scooter', '#46c2ff', '#ffffff', 30, 2.0, 'Leans into every turn.'],
    ['uranus-car', 'Long Night Car', '🚗', 'car', '#1f5fd6', '#ffd23f', 55, 2.1, 'Each pole of Uranus gets 42 years of night, so it has bright headlights.'],
    ['uranus-mech', 'Ring Walker', '🤖', 'mech', '#c0c0c0', '#46c2ff', 85, 1.8, 'Uranus has 13 thin dark rings.'],
  ],
  neptune: [
    ['gale-ufo', 'Gale Saucer', '🛸', 'ufo', '#1f5fd6', '#ffffff', 75, 2.5, 'Neptune’s winds reach 2,000 km/h, the fastest in the solar system.'],
    ['neptune-kart', 'Wind Kart', '🏎️', 'kart', '#1f5fd6', '#7fe8ff', 45, 2.4, 'A kart with a sail on top.'],
    ['neptune-glider', 'Storm Glider', '🪂', 'glider', '#46c2ff', '#ffffff', 60, 2.4, 'Rides around the Great Dark Spot storm.'],
    ['neptune-balloon', 'Deep Blue Balloon', '🎈', 'balloon', '#1f5fd6', '#7fe8ff', 55, 1.8, 'Neptune is so far away it takes 165 Earth years to go around the Sun.'],
    ['neptune-drone', 'Weather Drone', '🚁', 'drone', '#c0c0c0', '#1f5fd6', 60, 2.3, 'Measures Neptune’s wild winds.'],
    ['neptune-boat', 'Diamond Boat', '⛵', 'boat', '#ffffff', '#1f5fd6', 60, 2.3, 'Scientists think it might rain diamonds deep inside Neptune!'],
    ['neptune-board', 'Gust Board', '🛹', 'board', '#7fe8ff', '#1f5fd6', 40, 2.3, 'Catches gusts like a surfboard catches waves.'],
    ['neptune-scooter', 'Gale Scooter', '🛵', 'scooter', '#46c2ff', '#ffffff', 30, 2.0, 'Heavy enough not to blow away.'],
    ['neptune-mech', 'Anchor Walker', '🤖', 'mech', '#3a2a6a', '#7fe8ff', 85, 1.8, 'Heavy feet keep it on the ground in the wind.'],
  ],
  triton: [
    ['triton-kart', 'Backwards Kart', '🏎️', 'kart', '#ff9ad0', '#ffffff', 40, 2.3, 'Triton orbits Neptune backwards, the only big moon that does.'],
    ['triton-ufo', 'Geyser Saucer', '🛸', 'ufo', '#ff9ad0', '#7fe8ff', 65, 2.4, 'Triton has nitrogen geysers that shoot 8 km high.'],
    ['cantaloupe-sled', 'Cantaloupe Sled', '🛷', 'sled', '#c8a77a', '#7bdc5a', 30, 2.2, 'Triton’s bumpy ground looks like cantaloupe skin.'],
    ['triton-mech', 'Frost Walker', '🤖', 'mech', '#ffffff', '#ff9ad0', 80, 1.8, 'Triton is one of the coldest places we know: −235 °C.'],
    ['triton-drone', 'Flyby Drone', '🚁', 'drone', '#c0c0c0', '#ff9ad0', 55, 2.2, 'Voyager 2 flew past Triton in 1989.'],
    ['triton-car', 'Pink Ice Car', '🚗', 'car', '#ff9ad0', '#ffffff', 50, 2.1, 'Triton’s ice has a pinkish color.'],
    ['triton-scooter', 'Nitrogen Scooter', '🛵', 'scooter', '#7fe8ff', '#ffffff', 25, 2.0, 'Rides on frozen nitrogen.'],
    ['triton-board', 'Frost Board', '🛹', 'board', '#ffffff', '#ff9ad0', 35, 2.3, 'Hovers over the frost.'],
    ['triton-truck', 'Crater Truck', '🛻', 'monster', '#8a8a9a', '#ff9ad0', 75, 2.0, 'Big tires for bumpy ice.'],
  ],
  pluto: [
    ['heart-kart', 'Heart Kart', '💗', 'kart', '#ff9ad0', '#ffffff', 40, 2.3, 'Pluto has a giant heart-shaped plain called Tombaugh Regio.'],
    ['new-horizons-drone', 'New Horizons Drone', '🚁', 'drone', '#c0c0c0', '#ffd23f', 65, 2.3, 'New Horizons flew past Pluto in 2015 and sent the first close-up pictures.'],
    ['pluto-ufo', 'Dwarf Saucer', '🛸', 'ufo', '#c8a77a', '#ff9ad0', 70, 2.4, 'Pluto is a dwarf planet, smaller than our Moon.'],
    ['pluto-sled', 'Glacier Sled', '🛷', 'sled', '#ffffff', '#ff9ad0', 30, 2.2, 'Pluto has glaciers of frozen nitrogen.'],
    ['charon-car', 'Charon Car', '🚗', 'car', '#8a8a9a', '#ffffff', 55, 2.1, 'Pluto and its moon Charon always face each other.'],
    ['pluto-mech', 'Mountain Walker', '🤖', 'mech', '#ffffff', '#46c2ff', 85, 1.8, 'Climbs Pluto’s ice mountains, as tall as the Rockies.'],
    ['pluto-board', 'Heart Board', '🛹', 'board', '#ff9ad0', '#ffffff', 35, 2.3, 'Glides across the heart.'],
    ['pluto-scooter', 'Far Out Scooter', '🛵', 'scooter', '#b07cff', '#ffffff', 30, 2.0, 'Sunlight takes over 5 hours to reach Pluto.'],
    ['pluto-truck', 'Ice Truck', '🛻', 'monster', '#46c2ff', '#1d1d1d', 80, 2.0, 'Big tires for Pluto’s ice plains.'],
  ],
};

/** the order worlds were added (append only: the ride codes depend on it) */
const ORDER = ['mercury', 'venus', 'earth', 'moon', 'iss', 'mars', 'phobos', 'ceres', 'comet', 'jupiter', 'io', 'europa', 'ganymede', 'saturn', 'titan', 'enceladus', 'uranus', 'neptune', 'triton', 'pluto'];

const toRide = ([id, name, emoji, model, c, c2, price, speed, what, season]: Row): Ride => ({ id, name, emoji, model, c, c2, price, speed, what, season });
const cache = new Map<string, Ride[]>();
/** the 10 rides for sale on a world (its first ride, then the rest) */
export function ridesFor(world: string): Ride[] {
  let r = cache.get(world); if (r) return r;
  const b = bodyById(world); if (!b?.land) return [];
  r = [b.land.vehicle, ...(EXTRA[world] || []).map(toRide)]; cache.set(world, r); return r;
}
/** boats that sail Earth's oceans (they're sold, launched and parked at the harbors) */
export const isBoat = (v: Pick<Vehicle, 'model'> | null | undefined) => !!v && ['boat', 'sailboat', 'rowboat', 'jetski', 'fishboat', 'yacht'].includes(v.model);
export const rideById = (id: string): Ride | undefined => { for (const b of BODIES) if (b.land) { const v = ridesFor(b.id).find((x) => x.id === id); if (v) return v; } return undefined; };
/** a small number for a ride (world × 16 + place), sent online so other kids see it; 0 = on foot */
export function rideCode(id: string | null | undefined): number {
  if (!id) return 0;
  for (let w = 0; w < ORDER.length; w++) { const k = ridesFor(ORDER[w]).findIndex((x) => x.id === id); if (k >= 0) return w * 16 + k + 1; }
  return 0;
}
export function rideFromCode(code: number): Ride | null {
  if (!code || code < 1) return null;
  const w = Math.floor((code - 1) / 16), k = (code - 1) % 16;
  return ridesFor(ORDER[w] || '')[k] || null;
}
