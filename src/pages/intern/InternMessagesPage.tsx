import SupervisorMessagesPage from '../supervisor/SupervisorMessagesPage';

export default function InternMessagesPage() {
  // Same UI component works because backend /messages/contacts is role-scoped.
  return <SupervisorMessagesPage />;
}

