export type Author = {
  name: string;
  specialty?: string;
  image?: string;
  imagePosition?: string;
};

export const workAuthors = [
  { name: "Francisco Alípio de Oliveira Santiago", image: "/autores/francisco-alipio.jpg" },
  { name: "Lucivalda Viegas de Almeida", image: "/autores/lucivalda-almeida.jpg" },
  { name: "Leticia Padilha Mendes", image: "/autores/leticia-mendes.jpg" },
  { name: "Mariana Campos de Castro Ferreira", image: "/autores/mariana-ferreira.jpg" },
  { name: "Vinicio dos Santos Barros", image: "/autores/vinicio-barros.jpg", imagePosition: "center 40%" },
  { name: "Plinio da Cunha Leal", image: "/autores/plinio-leal.jpg", imagePosition: "center top" },
] satisfies readonly (Author & { image: string })[];
