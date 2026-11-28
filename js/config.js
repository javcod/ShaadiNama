// Edit everything about the wedding here. No other file needs changes.
window.WEDDING = {
  groom: "Sarvesh",
  bride: "Shivangi",
  weddingStart: "2026-12-11T18:30:00+05:30",
  city: "Lucknow",

  // After deploying apps-script/Code.gs, paste the Web App URL here (ends with /exec).
  albumScriptUrl: "https://script.google.com/macros/s/AKfycbyENxa15L_r9wys-uAZCD21-OpduzIgNotTnrtIwuk5qyvqs8Kw-k4CW8b-Ui81hTtO8A/exec",
  // Google Drive folder link for the album (shown as "Open full album").
  albumFolderUrl: "https://drive.google.com/drive/folders/1nrUSpvbTU05Zx7bah58QsW9uAYqmVMRe",
  // Optional: if you set UPLOAD_CODE in Code.gs, set the same code here.
  uploadCode: "",

  // Live updates app (PWA). Paste your OneSignal App ID here (it is public, safe to put here).
  // The OneSignal REST API key must ONLY go in Apps Script > Project Settings > Script Properties.
  onesignalAppId: "d5ecc16d-f898-4cb4-8452-910511af895c",
  adminName: "Prabhuji",

  hero: {
    image: "assets/img/hero.jpg",
    kicker: "The Wedding of",
    tagline: "Two hearts, two families, one beautiful forever.",
    dateText: "11 December 2026",
    placeText: "Lucknow"
  },

  // Photos for the moving strip (left to right). Add as many as you like.
  slides: [
    { src: "assets/img/slide-1.jpg", caption: "Two hands, one journey" },
    { src: "assets/img/slide-2.jpg", caption: "Shivangi" },
    { src: "assets/img/slide-3.jpg", caption: "Blessed and beautiful" },
    { src: "assets/img/slide-4.jpg", caption: "Every detail, cherished" },
    { src: "assets/img/slide-5.jpg", caption: "Glowing with joy" },
    { src: "assets/img/slide-6.jpg", caption: "Candid moments" },
    { src: "assets/img/slide-7.jpg", caption: "Wrapped in love" },
    { src: "assets/img/slide-8.jpg", caption: "Blessings all around" },
    { src: "assets/img/slide-9.jpg", caption: "Sarvesh & Shivangi" },
    { src: "assets/img/slide-10.jpg", caption: "Together, always" },
    { src: "assets/img/slide-11.jpg", caption: "Sarvesh" },
    { src: "assets/img/slide-12.jpg", caption: "11 · 12 · 2026" }
  ],

  venues: {
    home: {
      name: "Our Home",
      address: "Family residence, Lucknow (address shared with guests personally)",
      mapQuery: ""
    },
    palace: {
      name: "Aashirwaad Palace",
      address: "Kursi Road, Paharpur Chauraha, Kalyanpur (West), Lucknow, Uttar Pradesh 226026",
      mapQuery: "Aashirwaad Palace, Kursi Road, Paharpur Chauraha, Kalyanpur West, Lucknow"
    }
  },

  // time: "13:00" (24h) or "" for To be announced. venue: key from venues above, or "" for TBA.
  events: [
    {
      name: "Haldi", slogan: "Sun-kissed and haldi-glowed", icon: "haldi", date: "2026-12-09", time: "13:00", end: "16:00", venue: "home",
      note: "A bright, joyful start with turmeric, laughter and blessings.",
      dress: "Tones of yellow and white",
      swatches: ["#F6C945", "#FFE08A", "#FFF7E0", "#FFFFFF"],
      wash: "#B8770F",
      notifyTitle: "Haldi LIVE hai 💛",
      notify: "{name}, Haldi shuru ho gayi hai! Peele kapde pehno aur jaldi aao 🌼",
      photo: "assets/img/event-haldi.jpg"
    },
    {
      name: "Mehndi", slogan: "Rang laayi mehndi", icon: "mehndi", date: "2026-12-09", time: "19:00", end: "22:30", venue: "home",
      note: "An evening of henna, music and dance.",
      dress: "Tones of green and dark shades",
      swatches: ["#2F6B3A", "#4E8F52", "#1F3B2C", "#3A2A3F"],
      wash: "#2E5A23",
      notifyTitle: "Mehndi LIVE hai 🌿",
      notify: "{name}, Mehndi ki raat shuru! Haath taiyaar rakho, dholak baj rahi hai 🎉",
      photo: "assets/img/event-mehndi.jpg"
    },
    {
      name: "Shubh Vivah", slogan: "Two souls, one sacred journey", icon: "vivah", date: "2026-12-11", time: "18:30", end: "23:59", venue: "palace",
      note: "Guests welcome from 6:30 PM · Baraat procession at 7:00 PM · Wedding rituals through the night.",
      dress: "Royal Indian festive",
      swatches: ["#7A1F2B", "#C9A04A", "#1E6B52", "#1F3A7A"],
      highlight: true,
      wash: "#7A1F2B",
      notifyTitle: "Shubh Vivah LIVE hai 💍",
      notify: "{name}, Shubh Vivah ka samay aa gaya! Baraat nikalne wali hai, jaldi Aashirwaad Palace pahuncho 🥁",
      photo: "assets/img/event-vivah.jpg"
    }
  ],

  hashtags: ["#SarveshWedsShivangi", "#ShivangiKeSarvesh", "#Shivesh"],

  music: "assets/audio/wedding-music.mp3",
  familyLine: "With love, the families of Sarvesh & Shivangi"
};
