import { getPublicFormPageProps, type PublicFormPageProps } from "@/modules/instrumentos/server/public-form";
import FormResult from "@/modules/instrumentos/presentation/FormResult";

export const getServerSideProps = getPublicFormPageProps;

export default function FormResultPage({ form, publishedRevision }: PublicFormPageProps) {
  return <FormResult key={`${form.catalogKey}:${publishedRevision}`} form={form} publishedRevision={publishedRevision} />;
}
