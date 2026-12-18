"use strict";

const inventory = document.querySelector("#inventory-dialog");
const slots = document.querySelector("#slots");
const info = document.querySelector("#item-info");
const options = document.querySelector("#item-options");
const baseTab = document.querySelector("#base-tab");
const packTab = document.querySelector("#pack-tab");
const bagKey = SAVE_KEY+".items";
const gear = { base:[],pack:[],worn:false,weapon:null,armor:null,claimed:[],dropped:[] };
const capacity = {base:10,pack:30};
const weapons = {knife:3.8,gun:120,"sun blade":10,"nova rifle":200};
const armorTiers = {
  leather:{hp:4,color:0x995330,trim:0xefad63},
  chain:{hp:7,color:0x657693,trim:0xc5d8e9},
  iron:{hp:10,color:0xcad5dc,trim:0x445b74},
  diamond:{hp:20,color:0x38f7ea,trim:0x107fae}
};
// Determine a piece once from its original location, never on pickup/reload.
function armorTier(o) {
  if (o.tier) return o.tier;
  if (o.hp !== undefined || o.id.includes("/0:0/")) return "iron";
  let hash=profile.seed;
  for (const char of o.id) hash=Math.imul(hash^char.charCodeAt(0),16777619);
  hash=Math.imul(hash^(hash>>>16),0x45d9f3b);
  const roll=(hash>>>0)/4294967296;
  return roll<.004 ? "diamond" : roll<.17 ? "iron" : roll<.5 ? "chain" : "leather";
}
function itemLabel(o) {
  return o.kind==="armor" ? armorTier(o)+" armor" : itemNames[o.kind];
}
const itemNames = { meat:"Raw meat", "supply crate":"Field rations", armor:"Armor", knife:"Knife", gun:"Gun",
  "sun blade":"Sun blade", "nova rifle":"Nova rifle", backpack:"Backpack", medkit:"Medkit" };
const detail = { knife:"V to aim. Strike within 3.8 m with J.",gun:"V to aim up to 120 m. Press J to shoot.",
  "sun blade":"V to aim. Strike within 10 m for two portions.",
  "nova rifle":"V to aim up to 200 m. Yields two portions.",
  backpack:"Press P to wear it and gain 30 storage slots.",
  meat:"Restores 45 hunger and four hearts.",medkit:"Restores all ten hearts.",
  "supply crate":"Restores hunger and thirst completely." };
let container="base",selected=0;
try {
  const saved=JSON.parse(localStorage.getItem(bagKey));
  if (saved && Array.isArray(saved.base) && Array.isArray(saved.pack)) {
    for (const k of ["base","pack"]) gear[k]=saved[k].filter(i=>i && Object.hasOwn(itemNames,i.kind)).slice(0,capacity[k]);
    for (const k of ["claimed","dropped"]) if (Array.isArray(saved[k])) gear[k]=saved[k];
    gear.worn=!!saved.worn;
    gear.weapon=saved.weapon;
    gear.armor=saved.armor;
  }
} catch { /* Play in memory when storage is unavailable. */ }
function saveGear() {
  try {localStorage.setItem(bagKey,JSON.stringify(gear));} catch { /* Local storage is optional. */ }
  const packButton=document.querySelector("#pack");
  packButton.hidden=!gear.worn && !gear.base.some(i=>i.kind==="backpack");
  packButton.textContent=gear.worn ? "T · Pack" : "P · Wear";
}
const equippedWeapon=()=>gear.base.find(i=>i.id===gear.weapon)?.kind;
const equippedArmor=()=>gear.base.find(i=>i.kind==="armor" && i.id===gear.armor && i.hp>0);
function removeArmor() {
  const item=equippedArmor();
  if (!item) return;
  gear.armor=null;
  saveGear();
  if (inventory.open) drawBag(container,selected);
  else message("Armor removed · Stored in inventory");
}
function detach(item) {
  if (gear.armor===item.id) gear.armor=null;
  if (gear.weapon===item.id) gear.weapon=null;
}
function acquire(o) {
  if (gear.base.length>=capacity.base) {message("Inventory full · I to manage");return false;}
  const item={kind:o.kind,id:o.id};
  if (o.kind==="armor") {
    item.tier=armorTier(o);
    item.hp=o.hp ?? armorTiers[item.tier].hp;
  }
  gear.base.push(item);
  if (!o.dropped) gear.claimed.push(o.id);
  else gear.dropped=gear.dropped.filter(d=>d.id!==o.id);
  if (weapons[o.kind]) gear.weapon=o.id;
  const hint=o.kind==="armor" ? " · I to equip" : o.kind==="backpack" ? " · P to wear" : weapons[o.kind] ? " · V to aim · J to hunt" : o.kind==="meat" ? " · H to eat" : "";
  message(itemLabel(item)+hint);
  saveGear();
  return true;
}
function wearPack() {
  const index=gear.base.findIndex(i=>i.kind==="backpack");
  if (gear.worn || index<0) {message(gear.worn ? "Backpack equipped · T to open" : "Find a backpack first");return;}
  gear.base.splice(index,1);
  gear.worn=true;
  saveGear();
  if (inventory.open) drawBag("base",0);
  else message("Backpack equipped · T to open");
}
function useItem(item) {
  if (!item || !gear.base.includes(item)) return;
  const kind=item.kind;
  if (kind==="backpack") {wearPack();return;}
  if (weapons[kind]) gear.weapon=item.id;
  else if (kind==="armor") {
    if (item.id===gear.armor) { removeArmor();return; }
    gear.armor=item.id;
    message(itemLabel(item)+" equipped · K to remove");
  }
  else {
    if (kind==="meat") {
      survival.hunger=Math.min(100,survival.hunger+45);
      survival.health=Math.min(10,survival.health+4);
      message("Ate raw meat · "+survival.health+" hearts");
    } else if (kind==="supply crate") {
      survival.hunger=survival.thirst=100;
      message("Hunger and thirst restored");
    } else if (kind==="medkit") survival.health=10;
    gear.base.splice(gear.base.indexOf(item),1);
  }
  saveGear();
  if (inventory.open) drawBag(container,selected);
}
function transferItem(from,index) {
  const to=from==="pack"?"base":"pack",item=gear[from][index];
  if (!item || !gear.worn) return;
  if (gear[to].length>=capacity[to]) {
    info.textContent=(to==="pack"?"Backpack":"Inventory")+" full. Free a slot first.";
    return;
  }
  detach(item);
  gear[to].push(gear[from].splice(index,1)[0]);
  saveGear();
  drawBag(from,index);
}
function dropItem(from,index) {
  const item=gear[from][index];
  if (!item) return;
  detach(item);
  gear[from].splice(index,1);
  gear.dropped.push({...item,level:state.level,dropped:true,x:player.x,z:player.z});
  saveGear();
  drawBag(from,index);
}
function drawBag(which="base",index=0) {
  container=which;
  selected=Math.min(index,Math.max(0,gear[which].length-1));
  const pack=which==="pack", item=gear[which][selected];
  document.querySelector("#bag-title").textContent=pack ? "Backpack" : "Inventory";
  baseTab.textContent="Items "+gear.base.length+"/10";
  packTab.textContent=gear.worn ? "Backpack "+gear.pack.length+"/30" : "No backpack";
  packTab.disabled=!gear.worn;
  baseTab.classList.toggle("chosen",!pack);
  packTab.classList.toggle("chosen",pack);
  slots.replaceChildren();
  for (let i=0;i<capacity[which];i++) {
    const b=document.createElement("button"),o=gear[which][i];
    b.textContent=o ? itemLabel(o) : String(i+1);
    b.disabled=!o;
    if (o && (gear.weapon===o.id || gear.armor===o.id)) b.classList.add("equipped");
    b.classList.toggle("chosen",!!o && selected===i);
    b.addEventListener("click",()=>drawBag(which,i));
    slots.append(b);
  }
  info.textContent=item ? detail[item.kind] : (pack ? "Move items here from your inventory." : "Hold E near ground loot to pick it up.");
  if (item?.kind==="armor") {
    const tier=armorTier(item);
    const status=gear.armor===item.id ? "Equipped. Press K to take off." : pack ? "Move to inventory to equip." : "Equip to protect your hearts.";
    info.textContent=item.hp+"/"+armorTiers[tier].hp+" protection · "+status;
  }
  options.replaceChildren();
  if (!item) return;
  function button(text,fn) {
    const button=document.createElement("button");
    button.textContent=text;
    button.addEventListener("click",fn);
    options.append(button);
  }
  if (!pack) {
    const name=gear.armor===item.id ? "Take off" : item.kind==="backpack" ? "P · Wear" : weapons[item.kind] || item.kind==="armor" ? "Equip" : "Use";
    button(name,()=>useItem(item));
  }
  if (gear.worn) button(pack?"Move to inventory":"Move to backpack",()=>transferItem(which,selected));
  button("Drop",()=>dropItem(which,selected));
}
function openBag(pack=false) {
  if (pack && !gear.worn) {message("Find a backpack · P to wear");return;}
  drawBag(pack ? "pack" : "base");
  inventory.showModal();
  syncPlayback();
}
document.querySelector("#items").addEventListener("click",()=>openBag());
document.querySelector("#pack").addEventListener("click",()=>gear.worn ? openBag(true) : wearPack());
document.querySelector("#bag-close").addEventListener("click",()=>inventory.close());
baseTab.addEventListener("click",()=>drawBag("base"));
packTab.addEventListener("click",()=>drawBag("pack"));
inventory.addEventListener("close",()=>{syncPlayback(true);render();});
saveGear();
