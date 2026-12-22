import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from './PageHeader';
import DataTable from './DataTable';
import FormModal from './FormModal';
import ConfirmDialog from './ConfirmDialog';
import { useDebounce } from '../../hooks/useDebounce';
import { usePaged } from '../../hooks/usePaged';
import { getErrorMessage } from '../../utils/errors';

/**
 * List + search + filters + create/edit modal + delete confirmation for a simple resource.
 * service: { list, create, update, remove? }  (backed by the real API)
 */
export default function CrudPage({
  title, subtitle, entity, service, columns, fields, createFields, editFields, toDefaults = (r) => r,
  rowName = (r) => r.name, searchPlaceholder = 'Search…', filters = [], initialParams = {},
  allowCreate = true, allowDelete = true, extraActions = [], emptyHint, onChanged, reloadKey,
}) {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const { data, loading, error, params, update, setPage, reload } = usePaged(service.list, initialParams);
  const [form, setForm] = useState({ open: false, row: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { update({ q: debounced.trim() }); }, [debounced, update]);
  useEffect(() => { if (reloadKey) reload(); }, [reloadKey, reload]);

  const submit = async (values) => {
    if (form.row) await service.update(form.row.id, values);
    else await service.create(values);
    toast.success(`${entity} ${form.row ? 'updated' : 'created'}`);
    setForm({ open: false, row: null });
    reload();
    onChanged?.();
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await service.remove(toDelete.id);
      toast.success(`${entity} deleted`);
      setToDelete(null);
      reload();
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const allColumns = [
    ...columns,
    {
      key: '_actions', header: '', className: 'text-right', render: (row) => (
        <div className="flex justify-end gap-1">
          {extraActions.map((a) => (
            <button key={a.label} type="button" className="btn btn-ghost !p-1.5" title={a.label} aria-label={`${a.label}: ${rowName(row)}`} onClick={() => a.onClick(row, { reload })}>
              <a.icon className="h-4 w-4" />
            </button>
          ))}
          <button type="button" className="btn btn-ghost !p-1.5" title="Edit" aria-label={`Edit ${rowName(row)}`} onClick={() => setForm({ open: true, row })}><Pencil className="h-4 w-4" /></button>
          {allowDelete && <button type="button" className="btn btn-ghost !p-1.5 text-rose-600" title="Delete" aria-label={`Delete ${rowName(row)}`} onClick={() => setToDelete(row)}><Trash2 className="h-4 w-4" /></button>}
        </div>
      ),
    },
  ];

  const modalFields = form.row ? (editFields || fields) : (createFields || fields);
  const filtered = Boolean(params.q) || filters.some((f) => params[f.param] !== undefined && params[f.param] !== '');
  const openCreate = () => setForm({ open: true, row: null });

  return (
    <>
      <PageHeader
        title={title} subtitle={subtitle}
        actions={allowCreate && <button type="button" className="btn btn-primary" onClick={openCreate}><Plus className="h-4 w-4" /> New {entity.toLowerCase()}</button>}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input type="search" className="input pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={searchPlaceholder} aria-label={`Search ${title.toLowerCase()}`} />
        </div>
        {filters.map((f) => (
          <select key={f.param} className="input sm:w-48" value={params[f.param] ?? ''} onChange={(e) => update({ [f.param]: e.target.value })} aria-label={f.label}>
            <option value="">{f.label}</option>
            {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ))}
      </div>
      <DataTable
        columns={allColumns} page={data} loading={loading} error={error} onPage={setPage} onRetry={reload}
        emptyTitle={filtered ? `No ${title.toLowerCase()} match your filters` : `No ${title.toLowerCase()} yet`}
        emptyHint={filtered ? 'Try a different search.' : emptyHint}
        emptyAction={!filtered && allowCreate ? <button type="button" className="btn btn-primary" onClick={openCreate}><Plus className="h-4 w-4" /> New {entity.toLowerCase()}</button> : null}
      />
      <FormModal
        key={form.row?.id ?? 'new'} open={form.open} title={form.row ? `Edit ${entity.toLowerCase()}` : `New ${entity.toLowerCase()}`}
        fields={modalFields} defaults={form.row ? toDefaults(form.row) : {}} submitLabel={form.row ? 'Save changes' : `Create ${entity.toLowerCase()}`}
        onSubmit={submit} onClose={() => setForm({ open: false, row: null })}
      />
      <ConfirmDialog open={Boolean(toDelete)} danger busy={deleting} title={`Delete ${entity.toLowerCase()}?`} confirmLabel="Delete"
        message={toDelete ? `“${rowName(toDelete)}” will be permanently removed.` : ''} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </>
  );
}
