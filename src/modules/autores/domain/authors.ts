export type Author = {
  name: string;
  specialty?: string;
  image?: string;
  imagePosition?: string;
};

export const workAuthors = [
  { name: "Almir Vieira Dibai Filho", specialty: "Fisioterapeuta e docente da UFMA", image: "/autores/almir-dibai.png" },
  { name: "Plínio da Cunha Leal", specialty: "Médico e docente da UFMA", image: "/autores/plinio-leal.jpg", imagePosition: "center top" },
  { name: "Francisco Alípio de Oliveira Santiago", specialty: "Médico e doutorando do PPGSAD-UFMA", image: "/autores/francisco-alipio.jpg" },
  { name: "Lucivalda Viegas de Almeida", specialty: "Enfermeira e doutoranda do PPGSAD-UFMA", image: "/autores/lucivalda-almeida.jpg" },
  { name: "Vinício dos Santos Barros", specialty: "Fisioterapeuta e doutorando do PPGSAD-UFMA", image: "/autores/vinicio-barros.jpg", imagePosition: "center 40%" },
  { name: "Letícia Padilha Mendes", specialty: "Profissional de Educação Física e doutoranda do PPGSAD-UFMA", image: "/autores/leticia-mendes.jpg" },
  { name: "Mariana Campos de Castro Ferreira", specialty: "Fisioterapeuta e mestranda do PPGEF-UFMA", image: "/autores/mariana-ferreira.jpg" },
] satisfies readonly (Author & { image: string })[];
