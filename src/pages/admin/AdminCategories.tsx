import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Leaf, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { FormField, Input } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { ServiceError } from '../../services/storage';
import type { CropCategory } from '../../types';

export default function AdminCategories() {
  const { t } = useTranslation();
  const { categories, crops, addCategory, updateCategory, deleteCategory } = useData();
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CropCategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CropCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    crops.forEach((crop) => {
      map.set(crop.categoryId, (map.get(crop.categoryId) ?? 0) + 1);
    });
    return map;
  }, [crops]);

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
  };

  const openAdd = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setNameError('');
    setModalOpen(true);
  };

  const openEdit = (category: CropCategory) => {
    setEditing(category);
    setName(category.name);
    setDescription(category.description ?? '');
    setNameError('');
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setNameError(t('validation.categoryName'));
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateCategory(editing.id, name, description);
        toast(t('adminCategories.updatedToast'));
      } else {
        await addCategory(name, description);
        toast(t('adminCategories.addedToast'));
      }
      setModalOpen(false);
      setEditing(null);
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      if (code === 'duplicateCategory') {
        setNameError(t('validation.categoryDuplicate'));
      } else if (code === 'requiredFields') {
        setNameError(t('validation.categoryName'));
      } else {
        toast(t(code === 'notFound' ? 'errors.notFound' : 'errors.generic'), 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCategory(deleteTarget.id);
      toast(t('adminCategories.deletedToast'));
      setDeleteTarget(null);
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      toast(t(['notFound', 'notAllowed'].includes(code) ? `errors.${code}` : 'errors.generic'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('adminCategories.title')}
        description={t('adminCategories.subtitle')}
        actions={
          <Button onClick={openAdd} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            {t('adminCategories.add')}
          </Button>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title={t('adminCategories.empty')}
          action={
            <Button onClick={openAdd} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
              {t('adminCategories.add')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => {
            const count = counts.get(category.id) ?? 0;
            return (
              <article key={category.id} className="card flex min-w-0 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                      <Leaf className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-bold leading-snug text-ink">{category.name}</h2>
                      {category.description ? (
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">{category.description}</p>
                      ) : (
                        <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted">
                          {category.id}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge tone={count > 0 ? 'green' : 'slate'}>
                    {t('adminCategories.listings', { count })}
                  </Badge>
                </div>

                <p className="mt-4 flex-1 text-xs leading-relaxed text-muted">
                  {count > 0 ? t('adminCategories.inUse') : t('adminCategories.iconNote')}
                </p>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEdit(category)}
                    leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    {t('common.edit')}
                  </Button>
                  <Button
                    variant="dangerOutline"
                    size="sm"
                    onClick={() => setDeleteTarget(category)}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    {t('common.delete')}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? t('adminCategories.editTitle') : t('adminCategories.addTitle')}
        size="sm"
        closeOnOverlay={!saving}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" form="category-form" loading={saving}>
              {saving
                ? t('adminBuyers.saving')
                : editing
                  ? t('adminCategories.saveEdit')
                  : t('adminCategories.save')}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField
            label={t('adminCategories.name')}
            htmlFor="category-name"
            required
            error={nameError || undefined}
            hint={t('adminCategories.iconNote')}
          >
            <Input
              id="category-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (nameError) setNameError('');
              }}
              placeholder={t('adminCategories.namePh')}
              error={Boolean(nameError)}
              autoFocus
            />
          </FormField>
          <FormField label={t('adminCategories.description')} htmlFor="category-description">
            <textarea
              id="category-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t('adminCategories.descriptionPh')}
              rows={3}
              maxLength={300}
              className="field-input min-h-20 resize-y"
            />
          </FormField>
          {editing && (
            <p className="rounded-xl bg-surface px-3.5 py-3 text-xs leading-relaxed text-muted">
              {t('adminCategories.inUse')}
            </p>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDelete()}
        title={t('adminCategories.deleteTitle')}
        description={
          deleteTarget
            ? t('adminCategories.deleteDesc', { name: deleteTarget.name })
            : ''
        }
        confirmLabel={t('adminCategories.deleteConfirm')}
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}
