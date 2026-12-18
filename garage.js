"use strict";

// Speed and acceleration are multipliers of the starter's performance.
const cars = [
  { id:"coupe", name:"Red Coupe", price:0, speed:1, accel:1,
    paint:[0xf3272b,0xbd102b,0xff5140] },
  { id:"rally", name:"Azure Rally", price:1, speed:1.30, accel:1.35,
    paint:[0x1768ea,0x103790,0x369aff] },
  { id:"gt", name:"Solar GT", price:3, speed:1.65, accel:1.75,
    paint:[0xffb30a,0xbe5c08,0xffdc28] }
];
function requirement(index) { return index===0 ? 2 : 8 * 2**(index-1); }
const SAVE_KEY = "alpine-drive.progress.v2";
const profile = { balance:0, highest:0, visited:0, completed:false, owned:["coupe"], selected:"coupe",
  seed:Math.floor(Math.random()*4294967296), collected:[], fieldWins:{} };

function activeCar() { return cars.find(car => car.id === profile.selected); }
function unlocked(index) {
  return Number.isInteger(index) && index >= 0 && index <= profile.highest && index < courses.length;
}
function winText(n) { return n + (n === 1 ? " win" : " wins"); }

function restoreProgress() {
  const validCount = n => Number.isSafeInteger(n) && n >= 0;
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved) {
      if (validCount(saved.balance)) profile.balance = saved.balance;
      if (validCount(saved.highest)) profile.highest = Math.min(courses.length-1,saved.highest);
      profile.completed = saved.completed === true;
      if (validCount(saved.seed)) profile.seed = saved.seed;
      if (Array.isArray(saved.collected)) profile.collected=saved.collected;
      for (let i=0;i<courses.length;i++) {
        if (Array.isArray(saved.fieldWins?.[i])) profile.fieldWins[i]=saved.fieldWins[i];
      }
      profile.owned = cars.filter(car => !car.price || saved.owned?.includes(car.id)).map(car => car.id);
      if (profile.owned.includes(saved.selected)) profile.selected = saved.selected;
      if (unlocked(saved.level)) state.level = saved.level;
      profile.visited=unlocked(saved.visited) ? saved.visited : profile.highest;
      return;
    }
    // Import an existing game once. Old world totals unlock their respective
    // successors, and only the active world's total becomes spendable.
    const old = JSON.parse(localStorage.getItem("alpine-drive.progress.v1"));
    if (!Array.isArray(old?.wins)) return;
    for (let i=0; i<Math.min(3,old.wins.length); i++) {
      if (!validCount(old.wins[i]) || old.wins[i]<2) break;
      if (i<2) profile.highest = i+1;
    }
    profile.visited=profile.highest;
    if (unlocked(old.level)) state.level = old.level;
    if (validCount(old.wins[state.level])) profile.balance = old.wins[state.level];
  } catch { /* Local storage is optional for play. */ }
}

function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY,JSON.stringify({ ...profile, level:state.level }));
  } catch { /* Keep playing with in-memory progress. */ }
}

function awardWin() {
  const previous = profile.highest;
  profile.balance++;
  if (profile.balance >= requirement(state.level)) {
    if (state.level === courses.length-1) profile.completed = true;
    else profile.highest = Math.max(profile.highest,state.level+1);
  }
  saveProgress();
  showProgress();
  return previous < profile.highest;
}

const garage = document.querySelector("#garage");
const garageList = document.querySelector("#cars");
const garageButton = document.querySelector("#garage-open");

function chooseCar(car) {
  if (!profile.owned.includes(car.id)) {
    if (profile.balance < car.price) return;
    profile.owned.push(car.id);
    profile.balance = 0;
  }
  profile.selected = car.id;
  saveProgress();
  showProgress();
  if (state.finished) displayResult();
  render();
  garage.close();
}

function updateGarage() {
  document.querySelector("#wallet").textContent = winText(profile.balance);
  for (const [i,car] of cars.entries()) {
    const row = garageList.children[i];
    const btn = row.querySelector("button");
    const owned = profile.owned.includes(car.id);
    const selected = car === activeCar();
    row.classList.toggle("selected",selected);
    row.querySelector("small").textContent = Math.round(car.speed*course.limit*3.6)+" km/h";
    btn.textContent = selected ? "Driving" : owned ? "Select" : "Buy · "+winText(car.price);
    btn.disabled = selected || (!owned && profile.balance < car.price);
    btn.setAttribute("aria-label",btn.textContent+" · "+car.name);
  }
}

function openGarage() {
  if (!models || dialogOpen() || state.respawn) return;
  garage.showModal();
  syncPlayback();
  updateGarage();
  // Reuse the real vehicle meshes and one GL context for all three previews.
  const width = canvas.width, height = canvas.height;
  canvas.width = 480;
  canvas.height = 236;
  for (const [i,car] of cars.entries()) {
    renderer.camera(0,2.25,-5.9,0,.265,3.18);
    models[car.id]({ x:0,z:0,yaw:1.03,steer:0,travel:0,speed:0 });
    garageList.children[i].querySelector("canvas").getContext("2d").drawImage(canvas,0,0);
  }
  canvas.width = width;
  canvas.height = height;
  render();
}

for (const car of cars) {
  const row = document.createElement("article");
  row.innerHTML = '<canvas width="480" height="236" aria-hidden="true"></canvas>'+
    '<div><strong></strong><small></small></div><button type="button"></button>';
  row.querySelector("strong").textContent = car.name;
  row.querySelector("button").addEventListener("click",() => chooseCar(car));
  garageList.append(row);
}
garageButton.addEventListener("click",openGarage);
document.querySelector("#finish-shop").addEventListener("click",openGarage);
document.querySelector("#close-garage").addEventListener("click",() => garage.close());
garage.addEventListener("close",() => syncPlayback(true));
