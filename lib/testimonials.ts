/**
 * Customer testimonials for the homepage carousel: three real reviews supplied by the client
 * (December 2026), quoted word for word, except that review 1 originally named "Sticky Wings"; the
 * client asked for "YEET Resto" there instead.
 * Add a photo only if the customer agreed to share one; never publish invented reviews.
 */
export type Testimonial = {
  id: string;
  name: string;
  /** The review's own headline, if it has one. */
  title?: string;
  text: string;
  /** Star rating out of 5. */
  rating?: number;
  /** e.g. "Regular since 2025". Optional. */
  designation?: string;
  /**
   * Portrait (public path). Null shows the neutral placeholder portrait. `framed`: the picture is a
   * transparent cutout that already has its own sticker frame, so it is shown whole, unclipped.
   */
  photo: { src: string; width: number; height: number; framed?: boolean } | null;
};

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "kobir-miah",
    name: "Kobir Miah",
    title: "First Visit – Definitely Coming Back!",
    text: "Visited YEET Resto for the first time and I was really impressed! The food was absolutely delicious — especially the burgers, which were packed with flavour and perfectly cooked. The staff were friendly and welcoming, making the experience even better. Great atmosphere too — lively, clean, and comfortable. Overall, a fantastic spot for a casual meal. Can’t wait to go back",
    rating: 5,
    // Supplied by the client as this reviewer's photo.
    photo: { src: "/images/testimonials/kobir-miah.webp", width: 600, height: 447, framed: true },
  },
  {
    id: "ammar-masri",
    name: "Ammar Masri",
    text: "Pleasantly surprised. I ordered the zinger supreme combo and my wife got the wings, we also got the stick waffle. Honestly I was not expecting much, the menu looks like a menu from one of the restaurants in the UK where you would only order it after a late night out and need something to fill your stomach because they have everything and anything on the menu, usually that scares me. But the zinger was juicy and not over fried or under fried, it hit the spot. My wife enjoyed her wings. The waffle stick was ok but a bit dry as it needed a little sauce in addition to the topping it has. French fries need to be a bit crisper and saltier. Other than that will definitely be ordering again.",
    rating: 4,
    photo: null,
  },
  {
    id: "richard",
    name: "Richard",
    text: "Amazing food as always tonight, wings, wrap and loaded fries are excellent. I usually order for delivery but called in tonight and met the owner by chance, he’s very friendly and welcoming as are the employees. They never fail to impress",
    rating: 5,
    photo: null,
  },
];
