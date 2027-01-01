import { useId, useState } from 'react'
import { X } from '@phosphor-icons/react'
import { find, httpURL, photoURL, uid, update } from './model.js'
import { getLang, place, showDate, stored, t, terr, val } from './i18n.js'
import { Picker } from './parts'
import './editor.css'

const itemNames = { people: 'person', records: 'record', events: 'event', places: 'place' }
const dateHint = 'e.g. 1857 or c. 1900'
const imageTypes = 'image/png,image/jpeg,image/webp,image/gif'

function Field({ label, value, onChange, multiline, ...inputProps }) {
  const control = {
    ...inputProps,
    placeholder: t(inputProps.placeholder) || undefined,
    value: value ?? '',
    onChange: event => onChange(event.target.value),
  }
  return (
    <label className="archive-editor__field">
      <span>{t(label)}</span>
      {multiline ? <textarea rows={3} {...control} /> : <input {...control} />}
    </label>
  )
}

// A field whose stored value is English but which is shown and typed in the current language.
// The typed text is kept here, so that the field does not change under the reader's hands.
function ShownField({ kind, value, onChange, ...props }) {
  const show = { value: val, place, date: showDate }[kind]
  const [text, setText] = useState(() => show(value))
  return <Field {...props} value={text} onChange={next => { setText(next); onChange(stored[kind](next)) }} />
}

function PersonSelect({ db, label, exclude, value, onChange }) {
  return (
    <fieldset className="archive-editor__group">
      <legend>{t(label)}</legend>
      <Picker db={db} kind="people" label={t(label)} exclude={exclude} selected={value ? [value] : []}
        onChange={([id]) => onChange(id ?? '')} />
    </fieldset>
  )
}

function LinkList({ db, kind, label, selected = [], onChange, empty }) {
  return (
    <fieldset className="archive-editor__group">
      <legend>{t(label)}</legend>
      {db[kind].length
        ? <Picker db={db} kind={kind} label={t(label)} many selected={selected} onChange={onChange} />
        : <p className="archive-editor__hint">{t(empty)}</p>}
    </fieldset>
  )
}

function ImageUpload({ label, value, onChange, reading, setReading }) {
  const [error, setError] = useState('')
  const image = photoURL(value)

  async function readImage(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setError('')
    if (!imageTypes.split(',').includes(file.type)) {
      setError('Choose a PNG, JPEG, WebP or GIF image.')
      return
    }

    setReading(true)
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reader.onabort = reject
        reader.readAsDataURL(file)
      })
      if (!photoURL(data)) throw new Error('Unsupported image data.')
      onChange(data)
    } catch {
      setError('Could not read the image. Choose a file to try again.')
    } finally {
      setReading(false)
    }
  }

  return (
    <fieldset className="archive-editor__group">
      <legend>{t(label)}</legend>
      <div className="archive-editor__upload">
        {image && <img src={image} alt={t(`${label} preview`)} />}
        <input aria-label={t(`Upload ${label.toLowerCase()}`)} type="file" accept={imageTypes} disabled={reading} onChange={readImage} />
        {image && (
          <button type="button" className="archive-editor__text-button" disabled={reading}
            onClick={() => { onChange(''); setError('') }}>
            {t('Remove')}
          </button>
        )}
      </div>
      {reading && <p className="archive-editor__hint" role="status">{t('Reading image…')}</p>}
      {error && <p className="archive-editor__error" role="alert">{terr(error)}</p>}
    </fieldset>
  )
}

export function Editor({ db, spec, onSave, onClose }) {
  const key = JSON.stringify([spec.type, spec.id, spec.name, spec.person, spec.link?.child, spec.link?.side])
  return <EditorForm key={key} db={db} spec={spec} onSave={onSave} onClose={onClose} />
}

function EditorForm({ db, spec, onSave, onClose }) {
  const { type, id, link, person, name } = spec
  const entry = type === 'places' ? db.places.find(place => place.name === name) : find(db[type], id)
  const [draft, setDraft] = useState(() => {
    if (entry) return entry
    if (type === 'places') return { name: name ?? '' }
    if (type === 'records' || type === 'events') return { people: person ? [person] : [] }
    return {}
  })
  const [parentMode, setParentMode] = useState('new')
  const [parentId, setParentId] = useState('')
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const placeListId = useId()
  const useExistingParent = Boolean(link) && parentMode === 'existing'
  const title = link ? `Add ${link.side}` : `${entry ? 'Edit' : 'Add'} ${itemNames[type]}`

  function setField(field, value) {
    setDraft(current => ({ ...current, [field]: value }))
  }

  function bind(field) {
    return { value: draft[field], onChange: value => setField(field, value) }
  }

  function save(event) {
    event.preventDefault()
    if (reading) return
    setError('')

    try {
      let value
      if (useExistingParent) {
        value = find(db.people, parentId)
        if (!value) throw new Error('Choose an existing parent.')
      } else if (type === 'places') {
        const placeName = entry?.name ?? draft.name.trim()
        if (!entry && db.places.some(place => place.name === placeName)) {
          throw new Error('A place with this name already exists.')
        }
        if ([draft.lat, draft.lon].some(coordinate => coordinate == null || String(coordinate).trim() === '')) {
          throw new Error('Enter both latitude and longitude.')
        }
        value = { ...draft, name: placeName, lat: Number(draft.lat), lon: Number(draft.lon) }
      } else {
        value = { ...draft, id: entry?.id ?? uid() }
        if (type === 'people') {
          value.name = value.name?.trim()
          if (value.called != null) value.called = value.called.trim()
        } else {
          value.title = value.title?.trim()
          value.people ??= []
        }
        if (type === 'events') {
          value.place = value.place?.trim() ?? ''
          value.records ??= []
        }
        if (type === 'records') {
          const url = value.url?.trim() ?? ''
          if (url && (!httpURL(url) || !URL.canParse(url))) {
            throw new Error('Enter a valid website address starting with http:// or https://.')
          }
          value.url = url
        }
      }

      onSave(update(db, type, value, link))
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not save your changes.')
    }
  }

  return (
    <form className="archive-editor" onSubmit={save}>
      <header className="archive-editor__header">
        <h2>{t(title)}</h2>
        <button type="button" className="archive-editor__close" aria-label={t('Close editor')} onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      {getLang() === 'sv' && type !== 'places' && !useExistingParent && (
        <p className="archive-editor__hint">{t('The archive texts are stored in English. A text you change replaces the Swedish translation of that field.')}</p>
      )}

      {link && (
        <fieldset className="archive-editor__group">
          <legend>{t('Parent')}</legend>
          <div className="archive-editor__modes">
            {[['new', 'Add a new person'], ['existing', 'Choose an existing person']].map(([mode, label]) => (
              <label key={mode} className="archive-editor__choice">
                <input type="radio" name="archive-editor-parent-mode" checked={parentMode === mode}
                  onChange={() => { setParentMode(mode); setError('') }} />
                <span>{t(label)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {type === 'people' && (useExistingParent ? (
        <PersonSelect db={db} label="Existing person" exclude={link.child} value={parentId} onChange={setParentId} />
      ) : (
        <>
          <Field label="Full name" {...bind('name')} required />
          <Field label="Called name" {...bind('called')} />
          <div className="archive-editor__row">
            <ShownField kind="date" label="Birth date" {...bind('birth')} placeholder={dateHint} />
            <ShownField kind="date" label="Death date" {...bind('death')} placeholder={dateHint} />
          </div>
          <ShownField kind="value" label="Status" {...bind('status')} />
          <div className="archive-editor__row">
            <PersonSelect db={db} label="Father" exclude={draft.id} {...bind('father')} />
            <PersonSelect db={db} label="Mother" exclude={draft.id} {...bind('mother')} />
          </div>
          <Field label="Story" {...bind('story')} multiline />
          <Field label="Proof of parents" {...bind('proof')} multiline />
          <Field label="Facts (one per line)" {...bind('facts')} multiline />
          <Field label="Links (Label | URL | note, one per line)" {...bind('links')} multiline />
          <Field label="Notes" {...bind('notes')} multiline />
          <ImageUpload label="Photo" {...bind('photo')} reading={reading} setReading={setReading} />
        </>
      ))}

      {type === 'records' && (
        <>
          <Field label="Title" {...bind('title')} required />
          <div className="archive-editor__row">
            <ShownField kind="value" label="Record type" {...bind('kind')} />
            <ShownField kind="date" label="Date" {...bind('date')} placeholder={dateHint} />
          </div>
          <Field label="Description" {...bind('description')} multiline />
          <Field label="Citation" {...bind('citation')} />
          <Field label="Source URL" {...bind('url')} type="url" placeholder="https://" />
          <ImageUpload label="Image" {...bind('image')} reading={reading} setReading={setReading} />
          <div className="archive-editor__row">
            <ShownField kind="value" label="Original language" {...bind('language')} />
            <ShownField kind="value" label="Status" {...bind('status')} />
          </div>
          <Field label="Original text" {...bind('text')} multiline />
          <Field label="English translation" {...bind('translation')} multiline />
        </>
      )}

      {type === 'events' && (
        <>
          <ShownField kind="value" label="Title" {...bind('title')} required />
          <div className="archive-editor__row">
            <ShownField kind="date" label="Date" {...bind('date')} placeholder={dateHint} />
            <ShownField kind="place" label="Place" {...bind('place')} list={placeListId} />
            <datalist id={placeListId}>
              {db.places.map(row => <option key={row.name} value={place(row.name)} />)}
            </datalist>
          </div>
          <Field label="Story" {...bind('story')} multiline />
          <LinkList db={db} kind="records" label="Attached records" selected={draft.records}
            onChange={ids => setField('records', ids)} empty="No records yet." />
        </>
      )}

      {(type === 'events' || type === 'records') && (
        <LinkList db={db} kind="people" label="Linked people" selected={draft.people}
          onChange={ids => setField('people', ids)} empty="No people yet." />
      )}

      {type === 'places' && (
        <>
          <ShownField kind="place" label="Place name" {...bind('name')} required readOnly={Boolean(entry)} />
          <div className="archive-editor__row">
            <Field label="Latitude" {...bind('lat')} type="number" step="any" min={-90} max={90} required />
            <Field label="Longitude" {...bind('lon')} type="number" step="any" min={-180} max={180} required />
          </div>
        </>
      )}

      {error && <p className="archive-editor__error" role="alert">{terr(error)}</p>}
      <footer className="archive-editor__actions">
        <button type="button" className="archive-editor__button" onClick={onClose}>{t('Cancel')}</button>
        <button type="submit" className="archive-editor__button archive-editor__button--save" disabled={reading}>
          {t('Save')}
        </button>
      </footer>
    </form>
  )
}
