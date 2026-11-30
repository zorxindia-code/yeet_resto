/**
 * Customer testimonials for the homepage carousel.
 *
 * PLACEHOLDERS ONLY: no approved customer reviews have been supplied yet. Every entry is marked
 * `placeholder: true` and the carousel labels it as such on the page. Replace with real, approved
 * testimonials (and a photo the customer agreed to share) before launch; never publish invented
 * reviews or use a stock person as a customer.
 */
export type Testimonial = {
  id: string;
  name: string;
  text: string;
  /** e.g. "Regular since 2025". Optional. */
  designation?: string;
  /** Portrait (public path). Null shows the neutral placeholder portrait. */
  photo: { src: string; width: number; height: number } | null;
  placeholder?: boolean;
};

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "placeholder-1",
    name: "Customer name",
    text: "A real customer review will appear here once YEET supplies approved testimonials. This text is a placeholder.",
    designation: "Placeholder review 1",
    photo: null,
    placeholder: true,
  },
  {
    id: "placeholder-2",
    name: "Customer name",
    text: "Second placeholder slot for an approved review: what they ordered, what they loved, why they came back.",
    designation: "Placeholder review 2",
    photo: null,
    placeholder: true,
  },
  {
    id: "placeholder-3",
    name: "Customer name",
    text: "Third placeholder slot. Keep reviews short: two or three sentences read best in this card.",
    designation: "Placeholder review 3",
    photo: null,
    placeholder: true,
  },
];
