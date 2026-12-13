let clothes = [];

let WATER = {
  "Tops": 2700,
  "t-shirts": 2700,
  "Longsleeves": 3000,
  "Bottoms": 3000,
  "Shorts": 2500,
  "Skirts": 2500,
  "Jeans": 7250,
  "Hoodies": 3350,
  "Outerwear": 7000,
  "Shoes": 5000,
  "bags": 8000,
  "Accessories": null,
  "Other": null
};

document.addEventListener("DOMContentLoaded", function () {
  let form = document.getElementById("add_form");
  let categorySelect = document.getElementById("item_category");
  let saved = localStorage.getItem("wearme-clothes");

  if (saved) {
    clothes = JSON.parse(saved);
  }

  ensureIds();
  loadPlan();
  showWardrobe();
  showWaterHint();

  categorySelect.addEventListener("change", showWaterHint);

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    let name = document.getElementById("item_name").value;
    let category = categorySelect.selectedOptions[0].text;
    let priceText = document.getElementById("item_price").value;
    let price = null;

    if (priceText !== "") {
      price = Number(priceText);
    }
    let photo = document.getElementById("item_photo").files[0];

    if (!photo) {
      return;
    }

    let reader = new FileReader();

    reader.onload = function () {
      clothes.push({
        id: "c" + Date.now(),
        name: name,
        photo: reader.result,
        category: category,
        water: waterFor(category),
        price: price
      });
      localStorage.setItem("wearme-clothes", JSON.stringify(clothes));
      showWardrobe();
      form.reset();
      showWaterHint();
    };

    reader.readAsDataURL(photo);
  });

  let openPlanner = document.getElementById("open_planner");
  let backHome = document.getElementById("back_home");

  openPlanner.addEventListener("click", function () {
    document.body.classList.add("planner-open");
  });

  backHome.addEventListener("click", function () {
    document.body.classList.remove("planner-open");
  });

  setupPlanner();
});

function waterFor(category) {
  if (WATER[category] === undefined) {
    return null;
  }
  return WATER[category];
}

function waterText(litres) {
  if (litres === null || litres === undefined) {
    return "Water: not estimated";
  }
  return litres + " L";
}

function showWaterHint() {
  let hint = document.getElementById("water_hint");
  let categorySelect = document.getElementById("item_category");

  if (!hint || !categorySelect) {
    return;
  }

  let category = categorySelect.selectedOptions[0].text;
  hint.textContent = category + ": " + waterText(waterFor(category));
}

let DRAWERS = [
  { name: "Shirts", categories: ["Tops", "t-shirts", "Longsleeves"] },
  { name: "Pants", categories: ["Bottoms", "Jeans", "Shorts", "Skirts"] },
  { name: "Hoodies", categories: ["Hoodies"] },
  { name: "Outerwear", categories: ["Outerwear"] },
  { name: "Shoes", categories: ["Shoes"] },
  { name: "Bags", categories: ["bags"] },
  { name: "Accessories", categories: ["Accessories"] },
  { name: "Other", categories: ["Other"] }
];

function drawerName(category) {
  let found = DRAWERS.find(function (drawer) {
    return drawer.categories.indexOf(category) !== -1;
  });
  if (!found) {
    return "Other";
  }
  return found.name;
}

function showWardrobe() {
  let list = document.getElementById("clothes_list");
  list.innerHTML = "";
  let counts = wearCounts();

  DRAWERS.forEach(function (drawer) {
    let items = clothes.filter(function (item) {
      return drawerName(item.category) === drawer.name;
    });

    if (items.length === 0) {
      return;
    }

    let box = document.createElement("div");
    box.className = "drawer";

    let button = document.createElement("button");
    button.type = "button";
    button.className = "drawer-button";
    button.textContent = drawer.name;

    let panel = document.createElement("div");
    panel.className = "drawer-panel";

    items.forEach(function (item) {
      let card = document.createElement("article");
      card.className = "cloth";

      let img = document.createElement("img");
      img.src = item.photo;
      img.alt = item.name;

      let caption = document.createElement("p");
      caption.textContent = item.name;

      let waterLine = document.createElement("p");
      waterLine.textContent = waterText(item.water);

      let wornLine = document.createElement("p");
      wornLine.textContent = "Worn: " + (counts[item.id] || 0);

      card.appendChild(img);
      card.appendChild(caption);
      card.appendChild(waterLine);

      if (typeof item.price === "number") {
        let priceLine = document.createElement("p");
        priceLine.textContent = item.price + " zł";
        card.appendChild(priceLine);
      }

      card.appendChild(wornLine);

      let remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete";
      remove.textContent = "Delete";
      remove.addEventListener("click", function () {
        deleteClothes(item.id);
      });
      card.appendChild(remove);

      panel.appendChild(card);
    });

    button.addEventListener("click", function () {
      box.classList.toggle("open");
    });

    box.appendChild(button);
    box.appendChild(panel);
    list.appendChild(box);
  });

  showWaterTotal();
  showPriceTotal();
  showRarely(counts);
}

function showWaterTotal() {
  let totalEl = document.getElementById("water_total");

  if (!totalEl) {
    return;
  }

  let total = 0;

  clothes.forEach(function (item) {
    if (typeof item.water === "number") {
      total = total + item.water;
    }
  });

  totalEl.textContent = "Total water: " + total + " L";
}

function deleteClothes(id) {
  let item = findClothes(id);
  let name = item ? item.name : "this item";

  if (!confirm("Delete " + name + "?")) {
    return;
  }

  clothes = clothes.filter(function (piece) {
    return piece.id !== id;
  });
  localStorage.setItem("wearme-clothes", JSON.stringify(clothes));

  Object.keys(plan).forEach(function (day) {
    let dayPlan = plan[day] || {};

    Object.keys(dayPlan).forEach(function (slot) {
      if (dayPlan[slot] === id) {
        dayPlan[slot] = null;
      }
    });
  });

  savePlan();
  refreshPlanner();
  showWardrobe();
}

function refreshPlanner() {
  let week = document.getElementById("week_plan");

  if (!week) {
    return;
  }

  week.querySelectorAll(".day").forEach(function (dayBox) {
    let nameEl = dayBox.querySelector("p");

    if (!nameEl) {
      return;
    }

    let dayName = nameEl.textContent;

    dayBox.querySelectorAll(".place").forEach(function (button) {
      let slot = button.dataset.slot;
      let savedId = plan[dayName] && plan[dayName][slot];
      showChoice(button, findClothes(savedId));
    });
  });
}

function showPriceTotal() {
  let totalEl = document.getElementById("price_total");

  if (!totalEl) {
    return;
  }

  let total = 0;

  clothes.forEach(function (item) {
    if (typeof item.price === "number") {
      total = total + item.price;
    }
  });

  totalEl.textContent = "Total price: " + total + " zł";
}

function wearCounts() {
  let counts = {};

  clothes.forEach(function (item) {
    counts[item.id] = 0;
  });

  Object.keys(plan).forEach(function (day) {
    let seen = {};
    let dayPlan = plan[day] || {};

    Object.keys(dayPlan).forEach(function (slot) {
      let id = dayPlan[slot];

      if (!id || seen[id]) {
        return;
      }

      seen[id] = true;

      if (counts[id] === undefined) {
        counts[id] = 0;
      }

      counts[id] = counts[id] + 1;
    });
  });

  return counts;
}

function showRarely(counts) {
  let box = document.getElementById("rarely_used");

  if (!box) {
    return;
  }

  box.innerHTML = "";

  if (clothes.length === 0) {
    box.textContent = "Add clothes to see what you rarely wear.";
    return;
  }

  let rare = clothes.filter(function (item) {
    return (counts[item.id] || 0) < 3;
  });

  if (rare.length === 0) {
    box.textContent = "Every item has been worn at least 3 times.";
    return;
  }

  rare.forEach(function (item) {
    let line = document.createElement("p");
    line.textContent = item.name + " — Worn: " + (counts[item.id] || 0);
    box.appendChild(line);
  });
}

let plan = {};

let SLOT_CATEGORIES = {
  Top: ["Tops", "t-shirts", "Longsleeves", "Hoodies"],
  Bottom: ["Bottoms", "Jeans", "Shorts", "Skirts"],
  Outerwear: ["Outerwear", "Hoodies"],
  Accessory: ["Accessories", "bags"]
};

function ensureIds() {
  let changed = false;

  clothes.forEach(function (item, index) {
    if (!item.id) {
      item.id = "c" + index + "-" + Date.now();
      changed = true;
    }
  });

  if (changed) {
    localStorage.setItem("wearme-clothes", JSON.stringify(clothes));
  }
}

function loadPlan() {
  let savedPlan = localStorage.getItem("wearme-week-plan");

  if (savedPlan) {
    plan = JSON.parse(savedPlan);
  }
}

function savePlan() {
  localStorage.setItem("wearme-week-plan", JSON.stringify(plan));
}

function findClothes(id) {
  let found = null;

  clothes.forEach(function (item) {
    if (item.id === id) {
      found = item;
    }
  });

  return found;
}

function clothesForSlot(slot) {
  let allowed = SLOT_CATEGORIES[slot] || [];

  return clothes.filter(function (item) {
    return allowed.indexOf(item.category) !== -1;
  });
}

function showChoice(button, item) {
  button.innerHTML = "";

  if (!item) {
    button.textContent = button.dataset.slot;
    return;
  }

  let img = document.createElement("img");
  img.src = item.photo;
  img.alt = item.name;
  button.appendChild(img);
}

function openPicker(picker, dayName, slot, button) {
  picker.innerHTML = "";

  let title = document.createElement("p");
  title.textContent = dayName + ": choose a " + slot.toLowerCase();
  picker.appendChild(title);

  let matches = clothesForSlot(slot);

  if (matches.length === 0) {
    let empty = document.createElement("p");
    empty.textContent = "No clothes in this group yet. Add them in the wardrobe.";
    picker.appendChild(empty);
    return;
  }

  matches.forEach(function (item) {
    let choice = document.createElement("button");
    choice.type = "button";
    choice.className = "choice";

    let img = document.createElement("img");
    img.src = item.photo;
    img.alt = item.name;
    choice.appendChild(img);

    choice.addEventListener("click", function () {
      if (!plan[dayName]) {
        plan[dayName] = {};
      }
      plan[dayName][slot] = item.id;
      savePlan();
      showChoice(button, item);
      picker.innerHTML = "";
      showWardrobe();
    });

    picker.appendChild(choice);
  });

  let clear = document.createElement("button");
  clear.type = "button";
  clear.className = "choice-clear";
  clear.textContent = "Clear";
  clear.addEventListener("click", function () {
    if (plan[dayName]) {
      plan[dayName][slot] = null;
    }
    savePlan();
    showChoice(button, null);
    picker.innerHTML = "";
    showWardrobe();
  });
  picker.appendChild(clear);
}

function setupPlanner() {
  let planner = document.querySelector(".planner");
  let week = document.getElementById("week_plan");

  if (!planner || !week) {
    return;
  }

  let picker = document.createElement("div");
  picker.id = "picker";
  planner.insertBefore(picker, week);

  week.querySelectorAll(".day").forEach(function (dayBox) {
    let nameEl = dayBox.querySelector("p");

    if (!nameEl) {
      return;
    }

    let dayName = nameEl.textContent;

    dayBox.querySelectorAll(".place").forEach(function (button) {
      let slot = button.textContent.trim();
      button.dataset.slot = slot;

      button.addEventListener("click", function () {
        openPicker(picker, dayName, slot, button);
      });

      let savedId = plan[dayName] && plan[dayName][slot];
      let item = findClothes(savedId);

      if (item) {
        showChoice(button, item);
      }
    });
  });
}
