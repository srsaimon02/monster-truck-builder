/* what you unlock by beating levels: trucks, paint and drivers. at = how many levels you must have beaten. Looks only: every truck drives the same.
   paint = main, second and third colour */
window.LOOKS = {
  car: [
    { id: "pickup", name: "Pickup", at: 0, paint: ["#1f74d6", "#ff8a1c", "#ffd23f"] },
    { id: "farm", name: "Farm truck", at: 3, paint: ["#2f9f8c", "#fff1d0", "#d8371c"] },
    { id: "safari", name: "Safari truck", at: 7, paint: ["#e3b862", "#4a2f22", "#fff1d0"] },
    { id: "fire", name: "Fire engine", at: 13, paint: ["#d8281c", "#fff6e6", "#ffc21f"] },
    { id: "racer", name: "Street racer", at: 20, paint: ["#7a45c4", "#ffc21f", "#fff6e6"] },
    { id: "quarry", name: "Quarry truck", at: 26, paint: ["#f5a81c", "#2f2f35", "#fff1c4"] },
    { id: "shark", name: "Shark", at: 35, paint: ["#5a86a8", "#f6f4ea", "#d8371c"] },
    { id: "moon", name: "Moon truck", at: 45, paint: ["#f1ede0", "#f0701a", "#3f6fb0"] },
  ],
  paint: [
    { id: "own", name: "Its own colours", at: 0 },
    { id: "red", name: "Cherry red", at: 1, paint: ["#d3311f", "#fff1d8", "#ffc21f"] },
    { id: "green", name: "Leaf green", at: 2, paint: ["#3f9a3a", "#ffd84a", "#fff6dc"] },
    { id: "orange", name: "Orange", at: 9, paint: ["#f27a18", "#fff1d8", "#d8321f"] },
    { id: "pink", name: "Candy pink", at: 15, paint: ["#ef6aa2", "#fff1d8", "#7a3fc0"] },
    { id: "blue", name: "Sea blue", at: 23, paint: ["#2b9fb8", "#ffc21f", "#fff6e6"] },
    { id: "black", name: "Black", at: 32, paint: ["#3a3a44", "#e8501f", "#ffc21f"] },
    { id: "white", name: "White", at: 38, paint: ["#f4f0e4", "#2a6fd0", "#e0451f"] },
    { id: "gold", name: "Gold", at: 50, paint: ["#f2b21e", "#fff3bd", "#c4561a"] },
  ],
  driver: [
    { id: "racer", name: "Racing driver", at: 0 },
    { id: "mechanic", name: "Mechanic", at: 5 },
    { id: "granny", name: "Granny", at: 11 },
    { id: "pilot", name: "Pilot", at: 17 },
    { id: "astronaut", name: "Astronaut", at: 29 },
    { id: "robot", name: "Robot", at: 41 },
  ],
};
