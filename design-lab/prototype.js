(function () {
  "use strict";

  var direction = window.PROTOTYPE_DIRECTION || "quiet";
  var params = new URLSearchParams(window.location.search);
  var state = params.get("state") || "explore";
  var clean = params.get("clean") === "1";
  var app = document.getElementById("app");

  var directions = {
    quiet: {
      code: "A",
      title: "Quiet Field Notes",
      subtitle: "A contemporary field journal for the city",
      file: "quiet-field-notes.html",
      location: "VILNIUS / 54.6872° N, 25.2797° E",
      lensNote: "Seven quiet possibilities, selected for architectural curiosity.",
    },
    living: {
      code: "B",
      title: "Living Cartography",
      subtitle: "The city, interpreted for this moment",
      file: "living-cartography.html",
      location: "VILNIUS · NAUJAMIESTIS · 18:42",
      lensNote: "The city is leaning strange, open-air, and close enough to wander.",
    },
    orbital: {
      code: "C",
      title: "Orbital Theatre",
      subtitle: "Discovery staged around your attention",
      file: "orbital-theatre.html",
      location: "VILNIUS / LOCAL FIELD 03",
      lensNote: "Seven signals have entered your discovery field.",
    },
  };

  var config = directions[direction];
  document.body.classList.add("prototype-body", "direction-" + direction, "state-" + state);
  if (clean) document.body.classList.add("clean-capture");

  var discoveries = [
    {
      name: "Open Gallery",
      short: "OPEN GALLERY",
      x: 43,
      y: 56,
      match: "strong",
      index: "01",
    },
    { name: "MO Museum", short: "MO", x: 57, y: 43, match: "high", index: "02" },
    { name: "Sapieha Park", short: "SAPIEHA", x: 72, y: 29, match: "medium", index: "03" },
    { name: "Energy Museum", short: "ENERGY", x: 49, y: 25, match: "high", index: "04" },
    { name: "Paupys", short: "PAUPYS", x: 70, y: 63, match: "medium", index: "05" },
    { name: "River path", short: "NERIS", x: 30, y: 36, match: "quiet", index: "06" },
    { name: "Loftas", short: "TONIGHT", x: 30, y: 68, match: "now", index: "07" },
  ];

  function withState(nextState, extra) {
    var suffix = "?state=" + nextState;
    if (extra) suffix += "&" + extra;
    return config.file + suffix;
  }

  function renderLabBar() {
    return [
      '<aside class="lab-bar" aria-label="Prototype review controls">',
      '<a class="lab-bar__home" href="index.html">STAGE 1</a>',
      '<span class="lab-bar__direction">' + config.code + " / " + config.title + "</span>",
      '<nav class="lab-bar__states" aria-label="Prototype states">',
      navLink("explore", "Explore"),
      navLink("selected", "Selected"),
      navLink("onboarding", "Onboarding"),
      navLink("beacons", "Beacons"),
      "</nav>",
      '<span class="lab-bar__notice">CONCEPT DATA</span>',
      "</aside>",
    ].join("");
  }

  function navLink(key, label) {
    return (
      '<a href="' +
      withState(key) +
      '" ' +
      (state === key ? 'aria-current="page"' : "") +
      ">" +
      label +
      "</a>"
    );
  }

  function renderMapSvg() {
    return [
      '<svg class="map-drawing" viewBox="0 0 1000 700" role="img" aria-label="Purpose-built abstract spatial study of central Vilnius">',
      "<defs>",
      '<linearGradient id="riverTone" x1="0" x2="1"><stop offset="0"/><stop offset=".5"/><stop offset="1"/></linearGradient>',
      '<pattern id="microGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none"/></pattern>',
      "</defs>",
      '<rect class="map-base" width="1000" height="700"/>',
      '<rect class="map-grid" width="1000" height="700" fill="url(#microGrid)"/>',
      '<g class="districts">',
      '<path d="M38 58L293 31l79 166-58 149-266-32z"/>',
      '<path d="M390 30l274 4 41 190-105 100-238-125z"/>',
      '<path d="M702 21l258 43-20 262-231-102z"/>',
      '<path d="M31 364l287-3 116 135-99 181-301-48z"/>',
      '<path d="M449 344l248-98 109 126-54 264-267 31-83-170z"/>',
      '<path d="M817 345l154-2-4 329-202-34z"/>',
      "</g>",
      '<path class="river river-shadow" d="M-35 218C91 165 184 166 287 215c121 58 192 90 317 58 116-30 189-95 282-64 68 23 96 71 145 76"/>',
      '<path class="river" d="M-35 204C91 151 184 152 287 201c121 58 192 90 317 58 116-30 189-95 282-64 68 23 96 71 145 76"/>',
      '<g class="streets street-major">',
      '<path d="M68 614L804 56"/><path d="M195 690L787 35"/><path d="M22 420L965 550"/>',
      '<path d="M328 685L366 33"/><path d="M543 695L601 29"/><path d="M771 682L743 34"/>',
      '<path d="M48 329L950 407"/><path d="M70 530L906 301"/>',
      "</g>",
      '<g class="streets street-minor">',
      '<path d="M80 78L301 670"/><path d="M187 35L470 679"/><path d="M656 24L895 667"/>',
      '<path d="M33 112L934 633"/><path d="M18 581L919 92"/><path d="M123 683L917 146"/>',
      '<path d="M19 478C248 411 410 420 611 501s274 65 374 20"/>',
      '<path d="M85 267C286 325 442 313 618 215s255-62 342-21"/>',
      '<path d="M122 40L105 654"/><path d="M875 48L853 670"/>',
      "</g>",
      '<g class="blocks">',
      '<rect x="402" y="393" width="54" height="93"/><rect x="471" y="367" width="70" height="51"/>',
      '<rect x="555" y="343" width="40" height="82"/><rect x="617" y="352" width="85" height="48"/>',
      '<rect x="650" y="435" width="49" height="103"/><rect x="516" y="472" width="83" height="56"/>',
      '<rect x="246" y="440" width="62" height="44"/><rect x="198" y="501" width="90" height="66"/>',
      '<rect x="759" y="450" width="78" height="89"/><rect x="794" y="561" width="108" height="49"/>',
      '<rect x="425" y="92" width="76" height="58"/><rect x="533" y="91" width="49" height="99"/>',
      "</g>",
      '<g class="map-labels">',
      '<text x="542" y="452">OLD TOWN</text><text x="197" y="600">NAUJAMIESTIS</text>',
      '<text x="734" y="329">UŽUPIS</text><text x="486" y="177">ŠNIPIŠKĖS</text>',
      '<text class="river-label" x="119" y="188">NERIS</text>',
      "</g>",
      '<g class="contours"><path d="M678 430c56-40 135-24 166 35s4 119-61 143"/><path d="M700 453c41-26 93-12 117 29s8 82-37 107"/></g>',
      "</svg>",
    ].join("");
  }

  function beaconMarkup(item, forcedState) {
    var visualState = forcedState || item.match;
    var classes = "beacon beacon--" + visualState;
    var style = "";
    if (typeof item.x === "number")
      style = ' style="--x:' + item.x + "%;--y:" + item.y + '%"';
    return [
      '<button class="' +
        classes +
        '"' +
        style +
        ' aria-label="' +
        item.name +
        ", " +
        matchLabel(visualState) +
        '" data-discovery="' +
        item.name +
        '">',
      '<span class="beacon__hit">',
      '<span class="beacon__visual" aria-hidden="true">',
      '<span class="beacon__arc"></span><span class="beacon__ticks"></span><span class="beacon__core"></span>',
      visualState === "community" ? '<span class="beacon__community-ring"></span>' : "",
      visualState === "cluster"
        ? '<span class="beacon__cluster-dots"><i></i><i></i><i></i></span>'
        : "",
      "</span>",
      '<span class="beacon__index" aria-hidden="true">' + (item.index || "") + "</span>",
      "</span>",
      '<span class="beacon__label">' + (item.short || item.name) + "</span>",
      "</button>",
    ].join("");
  }

  function matchLabel(value) {
    var labels = {
      strong: "strong personal match",
      high: "high personal match",
      medium: "medium personal match",
      quiet: "exploratory recommendation",
      now: "happening now",
      selected: "selected discovery",
      community: "community discovery",
      cluster: "discovery area",
      hover: "hover preview",
      focus: "keyboard focus",
    };
    return labels[value] || "recommended discovery";
  }

  function renderBeaconLayer(selected) {
    return (
      '<div class="beacon-layer">' +
      discoveries
        .map(function (item, index) {
          return beaconMarkup(item, selected && index === 0 ? "selected" : null);
        })
        .join("") +
      "</div>"
    );
  }

  function renderIdentity() {
    var brand =
      direction === "quiet"
        ? "FIELD / VNO"
        : direction === "living"
          ? "NEAR / ELSEWHERE"
          : "FIELD OF POSSIBILITIES";
    return [
      '<header class="identity">',
      '<a href="index.html" class="identity__mark" aria-label="Design lab home"><i></i><i></i></a>',
      "<div><strong>" + brand + "</strong><span>" + config.subtitle + "</span></div>",
      "</header>",
      '<nav class="primary-nav" aria-label="Primary navigation"><a href="#" aria-current="page">EXPLORE</a><a href="#">SAVED</a><a href="#">PROFILE</a></nav>',
    ].join("");
  }

  function renderLens() {
    var lensNames = ["FOR YOU", "STRANGE", "QUIET", "OUTSIDE", "TONIGHT", "SURPRISE"];
    return [
      '<section class="lens-control" aria-label="Discovery lens">',
      '<p class="lens-control__eyebrow">DISCOVERY LENS</p>',
      '<div class="lens-control__options">',
      lensNames
        .map(function (lens, index) {
          return (
            '<button class="lens-option ' +
            (index === 0 ? "is-active" : "") +
            '" data-lens="' +
            lens +
            '"><span>' +
            ("0" + (index + 1)).slice(-2) +
            "</span>" +
            lens +
            "</button>"
          );
        })
        .join(""),
      "</div>",
      '<p class="lens-control__reading">' + config.lensNote + "</p>",
      "</section>",
    ].join("");
  }

  function renderLocationContext() {
    return [
      '<section class="location-context">',
      "<p>" + config.location + "</p>",
      "<strong>Current field</strong>",
      "<span>Central Vilnius · concept surface</span>",
      '<button class="recenter" type="button"><i aria-hidden="true"></i> RECENTER</button>',
      "</section>",
    ].join("");
  }

  function renderWorld(selected) {
    return [
      '<section class="world" aria-label="Vilnius discovery surface">',
      '<div class="world__atmosphere"></div>',
      '<div class="map-plane">' + renderMapSvg() + "</div>",
      '<div class="world__aperture" aria-hidden="true"><i></i><i></i><i></i></div>',
      renderBeaconLayer(selected),
      '<p class="map-caption">SPATIAL STUDY / NOT FOR NAVIGATION</p>',
      '<button class="list-toggle" type="button" aria-expanded="false">VIEW AS LIST</button>',
      '<div class="world__north" aria-hidden="true"><span>N</span><i></i></div>',
      "</section>",
    ].join("");
  }

  function renderMobileRail(selected) {
    return [
      '<section class="mobile-rail ' +
        (selected ? "mobile-rail--selected" : "") +
        '" aria-label="Recommended discoveries">',
      '<div class="mobile-rail__handle" aria-hidden="true"></div>',
      '<div class="mobile-rail__count"><button aria-label="Previous discovery">←</button><span>01 / 07</span><button aria-label="Next discovery">→</button></div>',
      "<p>" + (selected ? "SWIPE BETWEEN DISCOVERIES" : "NEXT NEAR YOU") + "</p>",
      "<strong>" +
        (selected ? "Open Gallery" : "A quiet route beside the Neris") +
        "</strong>",
      "<span>" +
        (selected
          ? "Drag upward for the full field note"
          : "Exploratory fit · 24 min concept walk") +
        "</span>",
      "</section>",
    ].join("");
  }

  function renderDetail() {
    return [
      '<article class="discovery-detail" aria-label="Selected discovery details">',
      '<div class="detail-photo detail-photo--architecture" role="img" aria-label="Abstract art-direction placeholder suggesting industrial Vilnius architecture">',
      "<span>ART-DIRECTION STUDY<br/>PHOTOGRAPHY RIGHTS PENDING</span>",
      "</div>",
      '<div class="detail-copy">',
      '<p class="detail-copy__sequence">DISCOVERY 01 / 07</p>',
      '<p class="detail-copy__context">NAUJAMIESTIS · OPEN-AIR ART</p>',
      "<h1>Open<br/>Gallery</h1>",
      '<p class="detail-copy__dek">Murals and installations threaded through a working industrial courtyard—best approached without a checklist.</p>',
      '<div class="detail-copy__reason"><span>WHY THIS MATCHES</span><strong>Architecture + unplanned wandering</strong><small>Strong fit · concept rationale</small></div>',
      '<ul class="traits" aria-label="Relevant traits"><li>OUTDOOR</li><li>LOCAL ART</li><li>GOOD ALONE</li></ul>',
      '<div class="detail-copy__facts"><span>DISTANCE</span><strong>1.4 km</strong><small>prototype value</small></div>',
      '<p class="detail-copy__source">EDITORIAL PROTOTYPE · PROVENANCE PENDING REVIEW</p>',
      '<div class="detail-actions"><button class="save-action" type="button" aria-pressed="false"><i aria-hidden="true"></i><span>SAVE</span></button><button class="route-action" type="button">ROUTE <span aria-hidden="true">↗</span></button></div>',
      "</div>",
      '<button class="detail-close" type="button" aria-label="Close selected discovery">CLOSE ×</button>',
      "</article>",
    ].join("");
  }

  function renderListAlternative() {
    return [
      '<section class="accessible-list" aria-label="Discoveries as a list" hidden>',
      '<div><p>NON-MAP VIEW / SAME RANKING</p><button class="list-close" type="button">CLOSE ×</button></div>',
      "<ol>",
      discoveries
        .slice(0, 5)
        .map(function (item) {
          return (
            '<li><button type="button"><span>' +
            item.index +
            "</span><strong>" +
            item.name +
            "</strong><small>" +
            matchLabel(item.match) +
            "</small></button></li>"
          );
        })
        .join(""),
      "</ol>",
      "</section>",
    ].join("");
  }

  function renderExplore(selected) {
    return [
      '<main class="prototype-screen explore-screen ' +
        (selected ? "has-selection" : "") +
        '">',
      renderIdentity(),
      renderWorld(selected),
      renderLens(),
      renderLocationContext(),
      '<section class="world-reading"><span>07</span><p>' +
        (selected
          ? "One discovery in focus; six remain in the field."
          : "Possibilities, not search results.") +
        "</p></section>",
      selected ? renderDetail() : "",
      renderMobileRail(selected),
      renderListAlternative(),
      '<footer class="prototype-footer"><span>CONCEPT DATA · STAGE 1</span><span>© MAP ART: PURPOSE-BUILT SVG</span></footer>',
      "</main>",
    ].join("");
  }

  function renderOnboarding() {
    var question =
      direction === "quiet"
        ? "Which place earns a margin note?"
        : direction === "living"
          ? "Where would you rather end up?"
          : "Which signal would you follow?";
    return [
      '<main class="prototype-screen onboarding-screen">',
      renderIdentity(),
      '<section class="onboarding-intro"><p>TASTE CALIBRATION / 03 OF 08</p><h1>' +
        question +
        "</h1><span>Choose instinctively. You can change this later.</span></section>",
      '<section class="choice-stage" aria-label="Taste comparison">',
      '<button class="taste-choice taste-choice--known" data-choice="known">',
      '<span class="choice-image choice-image--known" aria-hidden="true"><i></i><i></i><i></i></span>',
      '<span class="choice-number">A / 01</span><strong>The acclaimed room<br/>everyone recommends</strong><small>known · composed · occasion</small>',
      "</button>",
      '<div class="choice-axis" aria-hidden="true"><i></i><span>OR</span><i></i></div>',
      '<button class="taste-choice taste-choice--hidden" data-choice="hidden">',
      '<span class="choice-image choice-image--hidden" aria-hidden="true"><i></i><i></i><i></i></span>',
      '<span class="choice-number">B / 02</span><strong>The family-run table<br/>you almost walk past</strong><small>local · imperfect · discovered</small>',
      "</button>",
      "</section>",
      '<p class="choice-feedback" role="status">NO CHOICE YET / BOTH ARE VALID</p>',
      '<button class="onboarding-skip" type="button">NOT SURE / SKIP</button>',
      '<p class="onboarding-note">This prototype records no preference data.</p>',
      "</main>",
    ].join("");
  }

  function renderBeaconBoard() {
    var states = [
      { key: "quiet", name: "Default", note: "recommended" },
      { key: "strong", name: "High match", note: "strong + confident" },
      { key: "medium", name: "Medium match", note: "partial relevance" },
      { key: "hover", name: "Hover", note: "pointer preview" },
      { key: "focus", name: "Keyboard focus", note: "visible focus halo" },
      { key: "selected", name: "Selected", note: "foreground object" },
      { key: "community", name: "Community", note: "dashed provenance" },
      { key: "now", name: "Happening now", note: "temporal pulse" },
      { key: "cluster", name: "Area / cluster", note: "aggregate, not pile" },
    ];
    return [
      '<main class="prototype-screen beacon-screen">',
      renderIdentity(),
      '<header class="beacon-board__intro"><p>BEACON LANGUAGE / ' +
        config.code +
        "</p><h1>Relevance<br/>made spatial.</h1><span>Shape, rhythm, text, and structure reinforce every color signal.</span></header>",
      '<section class="beacon-board" aria-label="Beacon state comparison">',
      states
        .map(function (item, index) {
          var beaconItem = {
            name: item.name,
            short: item.key === "cluster" ? "03 PLACES" : "OPEN GALLERY",
            index: ("0" + (index + 1)).slice(-2),
          };
          return (
            '<article class="beacon-sample"><div>' +
            beaconMarkup(beaconItem, item.key) +
            "</div><p><strong>" +
            item.name +
            "</strong><span>" +
            item.note +
            "</span></p></article>"
          );
        })
        .join(""),
      "</section>",
      '<aside class="beacon-legend"><p>NON-COLOR REDUNDANCY</p><span>Arc length = relevance</span><span>Dash = community source</span><span>Pulse + “now” = live event</span><span>Double core = selected</span><span>Grouped dots = area</span></aside>',
      "</main>",
    ].join("");
  }

  function bindInteractions() {
    document.querySelectorAll(".beacon-layer .beacon").forEach(function (button) {
      button.addEventListener("click", function () {
        window.location.href = withState("selected");
      });
    });

    document.querySelectorAll(".lens-option").forEach(function (button) {
      button.addEventListener("click", function () {
        document.querySelectorAll(".lens-option").forEach(function (item) {
          item.classList.remove("is-active");
        });
        button.classList.add("is-active");
        document.body.setAttribute(
          "data-lens",
          button.getAttribute("data-lens").toLowerCase().replace(/s/g, "-"),
        );
        var reading = document.querySelector(".lens-control__reading");
        if (reading) reading.textContent = lensReading(button.getAttribute("data-lens"));
      });
    });

    var recenter = document.querySelector(".recenter");
    if (recenter)
      recenter.addEventListener("click", function () {
        document.querySelector(".world").classList.remove("is-recentering");
        void document.querySelector(".world").offsetWidth;
        document.querySelector(".world").classList.add("is-recentering");
      });

    var save = document.querySelector(".save-action");
    if (save)
      save.addEventListener("click", function () {
        var next = save.getAttribute("aria-pressed") !== "true";
        save.setAttribute("aria-pressed", String(next));
        save.querySelector("span").textContent = next ? "SAVED" : "SAVE";
      });

    var close = document.querySelector(".detail-close");
    if (close)
      close.addEventListener("click", function () {
        window.location.href = withState("explore");
      });

    var listToggle = document.querySelector(".list-toggle");
    var listPanel = document.querySelector(".accessible-list");
    var listClose = document.querySelector(".list-close");
    if (listToggle && listPanel)
      listToggle.addEventListener("click", function () {
        listPanel.hidden = false;
        listToggle.setAttribute("aria-expanded", "true");
        listPanel.querySelector("button").focus();
      });
    if (listClose && listPanel)
      listClose.addEventListener("click", function () {
        listPanel.hidden = true;
        listToggle.setAttribute("aria-expanded", "false");
        listToggle.focus();
      });

    document.querySelectorAll(".taste-choice").forEach(function (button) {
      button.addEventListener("click", function () {
        document.querySelectorAll(".taste-choice").forEach(function (item) {
          item.classList.toggle("is-muted", item !== button);
          item.classList.toggle("is-chosen", item === button);
        });
        var feedback = document.querySelector(".choice-feedback");
        feedback.textContent =
          button.getAttribute("data-choice") === "hidden"
            ? "CHOICE NOTED / YOU LEAN TOWARD THE UNEXPECTED"
            : "CHOICE NOTED / YOU VALUE A CONSIDERED OCCASION";
      });
    });
  }

  function lensReading(lens) {
    var copy = {
      "FOR YOU": config.lensNote,
      STRANGE: "Places with a little friction, oddness, or a story worth retelling.",
      QUIET: "Low-volume discoveries with room to notice where you are.",
      OUTSIDE: "Open-air possibilities weighted toward a longer wander.",
      TONIGHT: "Time-sensitive signals for the next few hours.",
      SURPRISE: "A strong-fit possibility, held just out of view.",
    };
    return copy[lens] || config.lensNote;
  }

  app.innerHTML =
    renderLabBar() +
    (state === "selected"
      ? renderExplore(true)
      : state === "onboarding"
        ? renderOnboarding()
        : state === "beacons"
          ? renderBeaconBoard()
          : renderExplore(false));
  bindInteractions();
})();
