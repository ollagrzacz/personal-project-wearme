/**
 * WEARMÉ — Main Application Script (Phase 2)
 * ------------------------------------------
 * This file:
 * 1. Fills the category dropdown from CATEGORIES
 * 2. Saves new clothes into localStorage (the browser's mini-database)
 * 3. Shows the wardrobe on the page
 *
 * localStorage only stores TEXT. Photos are turned into a long text
 * string (a data URL) so they can be saved too.
 */

const STORAGE_KEY = "wearme-wardrobe";
const PLAN_KEY = "wearme-week-plan";
const RARELY_USED_MAX = 3;
const MAX_PHOTO_SIDE = 800;
const PHOTO_QUALITY = 0.72;

const DAYS = [
  { id: "monday", label: "Monday" },
  { id: "tuesday", label: "Tuesday" },
  { id: "wednesday", label: "Wednesday" },
  { id: "thursday", label: "Thursday" },
  { id: "friday", label: "Friday" },
  { id: "saturday", label: "Saturday" },
  { id: "sunday", label: "Sunday" },
];

const OUTFIT_SLOTS = [
  {
    id: "top",
    label: "Top (required)",
    optional: false,
    categories: ["t-shirt", "longsleeve", "hoodie", "dress", "sweaters"],
  },
  {
    id: "bottom",
    label: "Bottom (required)",
    optional: false,
    categories: ["shorts", "sweatpants", "jeans"],
  },
  {
    id: "outerwear",
    label: "Outerwear (optional)",
    optional: true,
    categories: ["outerwear", "hoodie"],
  },
  {
    id: "accessories",
    label: "Accessories (optional)",
    optional: true,
    categories: ["accessories"],
  },
];

document.addEventListener("DOMContentLoaded", () => {
  fillCategoryDropdown();
  setupForm();
  setupPlanner();
  shrinkSavedPhotos(showWardrobe);
  setupAppInstall();
});

function setupAppInstall() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  navigator.serviceWorker.register("./sw.js").catch(() => {
    // Install-as-app only works from http:// or https://, not from a file:// double-click.
  });
}

function fillCategoryDropdown() {
  const select = document.getElementById("itemCategory");

  CATEGORIES.forEach((category) => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.label;
    select.appendChild(option);
  });

  select.addEventListener("change", () => {
    const hint = document.getElementById("waterHint");
    const category = findCategory(select.value);

    if (!category) {
      hint.textContent = "";
      return;
    }

    hint.textContent = "Estimated water used to make this: " + category.waterLiters + " litres";
  });
}

function findCategory(id) {
  return CATEGORIES.find((category) => category.id === id);
}

function setupForm() {
  const form = document.getElementById("addItemForm");
  const photoInput = document.getElementById("itemPhoto");
  const preview = document.getElementById("photoPreview");

  photoInput.addEventListener("change", () => {
    const file = photoInput.files[0];
    if (!file) {
      preview.hidden = true;
      return;
    }

    compressPhoto(file, (smallPhoto) => {
      preview.src = smallPhoto;
      preview.hidden = false;
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document.getElementById("itemName").value.trim();
    const categoryId = document.getElementById("itemCategory").value;
    const priceValue = document.getElementById("itemPrice").value;
    const file = photoInput.files[0];
    const category = findCategory(categoryId);

    if (!name || !category || !file) {
      return;
    }

    compressPhoto(file, (smallPhoto) => {
      const item = {
        id: Date.now().toString(),
        name: name,
        categoryId: category.id,
        categoryLabel: category.label,
        waterLiters: category.waterLiters,
        photo: smallPhoto,
        price: priceValue === "" ? null : Number(priceValue),
        timesWorn: 0,
      };

      const wardrobe = loadWardrobe();
      wardrobe.push(item);
      const saved = saveWardrobe(wardrobe);

      if (!saved) {
        return;
      }

      showWardrobe();
      form.reset();
      preview.hidden = true;
      document.getElementById("waterHint").textContent = "";
    });
  });
}

function compressPhoto(file, callback) {
  const reader = new FileReader();
  reader.onload = () => {
    shrinkDataUrl(reader.result, callback);
  };
  reader.readAsDataURL(file);
}

function shrinkDataUrl(dataUrl, callback) {
  const image = new Image();
  image.onload = () => {
    let width = image.width;
    let height = image.height;

    if (width > MAX_PHOTO_SIDE) {
      height = Math.round((height * MAX_PHOTO_SIDE) / width);
      width = MAX_PHOTO_SIDE;
    }
    if (height > MAX_PHOTO_SIDE) {
      width = Math.round((width * MAX_PHOTO_SIDE) / height);
      height = MAX_PHOTO_SIDE;
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(image, 0, 0, width, height);
    callback(canvas.toDataURL("image/jpeg", PHOTO_QUALITY));
  };
  image.src = dataUrl;
}

function shrinkSavedPhotos(done) {
  const wardrobe = loadWardrobe();
  const tooBig = wardrobe.filter((item) => item.photo && item.photo.length > 200000);

  if (tooBig.length === 0) {
    done();
    return;
  }

  let left = tooBig.length;
  tooBig.forEach((item) => {
    shrinkDataUrl(item.photo, (smallPhoto) => {
      item.photo = smallPhoto;
      left -= 1;
      if (left === 0) {
        saveWardrobe(wardrobe);
        done();
      }
    });
  });
}

function loadWardrobe() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return [];
  }
  return JSON.parse(saved);
}

function saveWardrobe(wardrobe) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(wardrobe));
    return true;
  } catch (error) {
    alert("The browser is full. Delete a few items, then try again. New photos are already shrunk so more clothes can fit.");
    return false;
  }
}

function showWardrobe() {
  const grid = document.getElementById("wardrobeGrid");
  const wardrobe = loadWardrobe();

  grid.innerHTML = "";

  if (wardrobe.length === 0) {
    grid.innerHTML = '<p class="empty-state">No clothes yet. Add your first item above.</p>';
    showPlanner();
    showImpact();
    return;
  }

  wardrobe.forEach((item) => {
    const card = document.createElement("article");
    card.className = "item-card";

    const priceText = item.price === null ? "No price added" : item.price + " zł";

    const worn = item.timesWorn || 0;

    card.innerHTML =
      '<img src="' + item.photo + '" alt="' + item.name + '">' +
      '<div class="item-card-body">' +
        "<h3>" + item.name + "</h3>" +
        "<p>" + item.categoryLabel + "</p>" +
        "<p>" + item.waterLiters + " L water</p>" +
        "<p>" + priceText + "</p>" +
        "<p>Worn " + worn + " time" + (worn === 1 ? "" : "s") + "</p>" +
        '<button type="button" class="btn btn-delete" data-id="' + item.id + '">Delete</button>' +
      "</div>";

    grid.appendChild(card);
  });

  grid.querySelectorAll(".btn-delete").forEach((button) => {
    button.addEventListener("click", () => {
      deleteItem(button.dataset.id);
    });
  });

  showPlanner();
  showImpact();
}

function addOneWear(id) {
  const wardrobe = loadWardrobe();

  wardrobe.forEach((item) => {
    if (item.id === id) {
      item.timesWorn = (item.timesWorn || 0) + 1;
    }
  });

  saveWardrobe(wardrobe);
}

function showImpact() {
  const statsBox = document.getElementById("impactStats");
  const rarelyBox = document.getElementById("rarelyUsedList");
  const wardrobe = loadWardrobe();

  let totalWater = 0;
  let totalPrice = 0;
  let pricedCount = 0;

  wardrobe.forEach((item) => {
    totalWater += item.waterLiters || 0;
    if (item.price !== null && item.price !== undefined) {
      totalPrice += item.price;
      pricedCount += 1;
    }
  });

  statsBox.innerHTML =
    '<div class="stat-box"><p>Items</p><strong>' + wardrobe.length + "</strong></div>" +
    '<div class="stat-box"><p>Water to produce</p><strong>' + totalWater + " L</strong></div>" +
    '<div class="stat-box"><p>Wardrobe value</p><strong>' +
      (pricedCount === 0 ? "—" : totalPrice + " zł") +
    "</strong></div>";

  const rarelyUsed = wardrobe.filter((item) => (item.timesWorn || 0) < RARELY_USED_MAX);

  rarelyBox.innerHTML = "";

  if (wardrobe.length === 0) {
    rarelyBox.innerHTML = '<p class="empty-state">Add clothes to see which ones you rarely wear.</p>';
    return;
  }

  if (rarelyUsed.length === 0) {
    rarelyBox.innerHTML = '<p class="empty-state">You are wearing your clothes often. Nothing unused right now.</p>';
    return;
  }

  rarelyUsed.forEach((item) => {
    const worn = item.timesWorn || 0;
    const card = document.createElement("article");
    card.className = "item-card";
    card.innerHTML =
      '<img src="' + item.photo + '" alt="' + item.name + '">' +
      '<div class="item-card-body">' +
        "<h3>" + item.name + "</h3>" +
        "<p>Worn " + worn + " time" + (worn === 1 ? "" : "s") + "</p>" +
        "<p>Consider reusing, selling, or donating.</p>" +
      "</div>";
    rarelyBox.appendChild(card);
  });
}

function deleteItem(id) {
  const wardrobe = loadWardrobe().filter((item) => item.id !== id);
  saveWardrobe(wardrobe);

  const plan = loadPlan();
  DAYS.forEach((day) => {
    OUTFIT_SLOTS.forEach((slot) => {
      if (plan[day.id][slot.id] === id) {
        plan[day.id][slot.id] = null;
      }
    });
  });
  savePlan(plan);

  showWardrobe();
}

function emptyDayOutfit() {
  return {
    top: null,
    bottom: null,
    outerwear: null,
    accessories: null,
  };
}

function emptyPlan() {
  return {
    monday: emptyDayOutfit(),
    tuesday: emptyDayOutfit(),
    wednesday: emptyDayOutfit(),
    thursday: emptyDayOutfit(),
    friday: emptyDayOutfit(),
    saturday: emptyDayOutfit(),
    sunday: emptyDayOutfit(),
  };
}

function loadPlan() {
  const saved = localStorage.getItem(PLAN_KEY);
  if (!saved) {
    return emptyPlan();
  }

  const parsed = JSON.parse(saved);
  const plan = emptyPlan();

  DAYS.forEach((day) => {
    const savedDay = parsed[day.id];
    if (!savedDay || Array.isArray(savedDay)) {
      return;
    }
    plan[day.id] = {
      top: savedDay.top || null,
      bottom: savedDay.bottom || null,
      outerwear: savedDay.outerwear || null,
      accessories: savedDay.accessories || null,
    };
  });

  return plan;
}

function savePlan(plan) {
  localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
}

function itemsForSlot(wardrobe, slot) {
  return wardrobe.filter((item) => slot.categories.indexOf(item.categoryId) !== -1);
}

function setupPlanner() {
  const planner = document.getElementById("weekPlanner");

  planner.addEventListener("change", (event) => {
    const select = event.target.closest("[data-slot]");
    if (!select) {
      return;
    }

    const plan = loadPlan();
    const dayId = select.dataset.day;
    const slotId = select.dataset.slot;
    const previousId = plan[dayId][slotId];
    const nextId = select.value === "" ? null : select.value;

    plan[dayId][slotId] = nextId;
    savePlan(plan);

    if (nextId && nextId !== previousId) {
      addOneWear(nextId);
    }

    showWardrobe();
  });

  showPlanner();
}

function slotSelectHtml(dayId, slot, wardrobe, chosenId) {
  const items = itemsForSlot(wardrobe, slot);
  const emptyText = slot.optional ? "None — skip this" : "Choose one";
  const chosen = wardrobe.find((item) => item.id === chosenId);
  const slotClass = chosen ? "outfit-slot outfit-slot--chosen" : "outfit-slot";

  let html =
    '<div class="' + slotClass + '">' +
      "<label>" + slot.label + "</label>" +
      '<div class="outfit-pick">' +
        '<select data-day="' + dayId + '" data-slot="' + slot.id + '">' +
          '<option value="">' + emptyText + "</option>";

  items.forEach((item) => {
    const selected = item.id === chosenId ? " selected" : "";
    html += '<option value="' + item.id + '"' + selected + ">" + item.name + "</option>";
  });

  html += "</select>";

  if (chosen) {
    html += '<img src="' + chosen.photo + '" alt="">';
  }

  html += "</div></div>";
  return html;
}

function showPlanner() {
  const planner = document.getElementById("weekPlanner");
  const wardrobe = loadWardrobe();
  const plan = loadPlan();

  planner.innerHTML = "";

  if (wardrobe.length === 0) {
    planner.innerHTML = '<p class="empty-state">Add clothes first, then you can plan outfits for the week.</p>';
    return;
  }

  DAYS.forEach((day) => {
    const dayCard = document.createElement("div");
    dayCard.className = "day-card";
    const outfit = plan[day.id];

    let slotsHtml = "";
    OUTFIT_SLOTS.forEach((slot) => {
      slotsHtml += slotSelectHtml(day.id, slot, wardrobe, outfit[slot.id]);
    });

    dayCard.innerHTML = "<h3>" + day.label + "</h3>" + '<div class="slot-list">' + slotsHtml + "</div>";
    planner.appendChild(dayCard);
  });
}
