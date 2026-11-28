import { useRef, useState } from 'react'
import { filesFromDrop, type PickedFiles } from '../lib/dropFiles'
import { isPt, tr } from '../lib/i18n'
import { COARSE } from '../lib/pointer'

interface Props {
  /** A promise, since walking a dropped folder can take a while and the loading screen should cover it */
  onFiles: (picked: Promise<PickedFiles>) => void
}

/** The file drop target, dressed as a record sleeve. The record slides out when you hover or drag over it. */
export function DropZone({ onFiles }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const openPicker = () => inputRef.current?.click()

  return (
    <div
      className={dragging ? 'sleeve is-dragging' : 'sleeve'}
      role="button"
      tabIndex={0}
      aria-label={tr(
        'Drop your Spotify, Apple Music, YouTube Music or Last.fm data here, or press Enter to choose files',
        'Solte aqui seus dados do Spotify, Apple Music, YouTube Music ou Last.fm, ou aperte Enter para escolher os arquivos',
      )}
      onClick={openPicker}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openPicker()
        }
      }}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        // Text or a link dragged here isn't an upload, so it shouldn't end in one's error
        if (e.dataTransfer.types.includes('Files')) onFiles(filesFromDrop(e.dataTransfer))
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".zip,.json,.csv"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = '' // so picking the same file again still fires onChange
          if (files.length > 0) onFiles(Promise.resolve({ files, unreadable: [] }))
        }}
      />
      <div className="sleeve__record" aria-hidden="true">
        <span className="sleeve__label" />
      </div>
      <div className="sleeve__cover">
        <p className="sleeve__title">
          {dragging ? (
            <>
              {tr('Drop it', 'Pode soltar')}
              <br />
              <em>{tr('right here.', 'aqui mesmo.')}</em>
            </>
          ) : (
            <>
              {/* Phones can't drag files, so there it's a tap */}
              {isPt() ? (COARSE ? 'Adicione seu' : 'Solte seu') : COARSE ? 'Add your' : 'Drop your'}{' '}
              <br className="sleeve__break" />
              {tr('music export', 'arquivo de música')}
              <br />
              {tr('here.', 'aqui.')}
            </>
          )}
        </p>
        <p className="sleeve__hint">
          {isPt() ? (
            <>
              O <code>.zip</code> do Spotify, da Apple ou do Google Takeout
              <span className="landing__more"> (todas as partes, se a Apple mandou várias), ou a pasta que sai dele</span>, ou um <code>.csv</code> do Last.fm.
            </>
          ) : (
            <>
              The <code>.zip</code> from Spotify, Apple or Google Takeout
              <span className="landing__more"> (every part, if Apple sent several), or the folder it unzips to</span>, or a Last.fm <code>.csv</code>.
            </>
          )}
        </p>
        <span className="sleeve__cta" aria-hidden="true">
          <b>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
            </svg>
            {tr('Choose file', 'Escolher arquivo')}
          </b>
          {!COARSE && <span>{tr('or drag it here', 'ou arraste para cá')}</span>}
        </span>
      </div>
    </div>
  )
}
