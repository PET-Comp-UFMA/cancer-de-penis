import FormEditor from '@/modules/formularios/presentation/FormEditor';

export default function AdminResultsPreview() {
  return <FormEditor user={{ id: 'test-admin', username: 'Admin de teste', roles: ['admin'] }} formId="color-form" />;
}
