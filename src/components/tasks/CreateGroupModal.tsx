import GroupFormModal from '../groups/GroupFormModal';

export default function CreateGroupModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  return <GroupFormModal open={open} onClose={onClose} onSuccess={onCreated} mode="create" />;
}
