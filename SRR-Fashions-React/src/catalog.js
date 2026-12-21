export const storePhone = "919032666032";
export const groups = [
  "Anarkalis",
  "3-Piece Sets",
  "2-Piece Sets",
  "Short Tops",
  "T-Shirts",
];
export const items = [
  {
    id: "red",
    name: "Gulnaar Anarkali",
    color: "Crimson red",
    hue: "#be102b",
    group: [0],
    style: "Anarkali",
    description:
      "Fine gold vines trace a square neckline. A softly pleated skirt falls from the waist, with a sheer embroidered dupatta to match.",
    x: "-33%",
    y: "-48%",
  },
  {
    id: "yellow",
    name: "Amal Kurta Set",
    color: "Butter yellow",
    hue: "#f2d984",
    group: [1],
    style: "3-Piece Set",
    description:
      "Small rose motifs dot the straight kurta and echo across an ivory dupatta. The scalloped edge picks up the yellow of the matching trousers.",
    x: "-33%",
    y: "-48%",
  },
  {
    id: "wine",
    name: "Meher Anarkali",
    color: "Deep maroon",
    hue: "#542730",
    group: [0],
    style: "Anarkali",
    description:
      "A gold floral motif with touches of vermilion sits below the round neckline. A fine gold edge follows the length of the maroon dupatta.",
    x: "-33%",
    y: "-47%",
  },
  {
    id: "pink",
    name: "Gulabi Printed Anarkali",
    color: "Fuchsia pink",
    hue: "#c12869",
    group: [0],
    style: "Anarkali",
    description:
      "A fine dotted print flows into a full skirt. Diagonal stripes and an ornate border give the matching dupatta a contrasting finish.",
    x: "-33%",
    y: "-74%",
  },
  {
    id: "mint",
    name: "Noor Anarkali Set",
    color: "Mint green",
    hue: "#abded1",
    group: [0, 1],
    style: "3-Piece Anarkali Set",
    description:
      "Flowering vines frame a neat row of covered buttons. Scattered blooms continue onto the pleated skirt and scalloped dupatta, with matching trousers underneath.",
    x: "-30%",
    y: "-8%",
  },
  {
    id: "navy",
    name: "Indigo Print Kurta Set",
    color: "Indigo blue",
    hue: "#1e2d48",
    group: [2],
    style: "2-Piece Set",
    description:
      "A long V-neck kurta with a tiny repeating floral print, paired with narrow striped trousers.",
    panel: 0,
  },
  {
    id: "ivory",
    name: "Rose Peplum Top",
    color: "Ivory",
    hue: "#f2e8d6",
    group: [3],
    style: "Short Top",
    description:
      "A square neck, puff sleeves and a softly gathered hem in an ivory floral print.",
    panel: 1,
  },
  {
    id: "cocoa",
    name: "Classic Crew Tee",
    color: "Cocoa brown",
    hue: "#75422f",
    group: [4],
    style: "T-Shirt",
    description:
      "A relaxed short-sleeved T-shirt in warm cocoa with a simple crew neck.",
    panel: 2,
  },
  {
    id: "peach",
    name: "Blush Kurta Set",
    color: "Peach pink",
    hue: "#e7a186",
    group: [2],
    style: "2-Piece Set",
    description:
      "Tonal floral embroidery follows the neckline and sleeves of this blush kurta, paired with straight trousers.",
    panel: 3,
  },
];
export const slides = [
  {
    tag: "The Festive Edit",
    title: "Anarkali",
    italic: "Royale",
    item: "red",
    group: 0,
    alt: "Gulnaar Anarkali in a lantern-lit palace",
  },
  {
    tag: "The Pastel Edit",
    title: "Mint",
    italic: "& Jasmine",
    item: "mint",
    group: 1,
    alt: "Mint floral embroidery and a scalloped dupatta in a palace garden",
  },
  {
    tag: "The Print Edit",
    title: "A Rose",
    italic: "in Bloom",
    item: "pink",
    group: 0,
    alt: "A fuchsia printed Anarkali and a striped dupatta in the evening light",
  },
];

// Use stable IDs for lookbook matches so the product grid can be reordered.
export const reelFrames = [
  { item: "red", image: "crimson", part: "", pos: "68%", phone: "73%" },
  { item: "yellow", image: "duo", part: "upper", pos: "71%", phone: "78%" },
  { item: "wine", image: "duo", part: "lower", pos: "72%", phone: "79%" },
  { item: "pink", image: "garden", part: "lower", pos: "71%", phone: "78%" },
  { item: "mint", image: "garden", part: "upper", pos: "71%", phone: "78%" },
];
