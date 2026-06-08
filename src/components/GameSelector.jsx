import { useState } from 'react'
import games from '../data/games.js'

export default function GameSelector({ value, onChange }) {
  const [search, setSearch] = useState('')

  const filtered = games.filter(g =>
    g.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-3">
      {/* Search bar */}
      <input
        type="text"
        placeholder="🔍 Search game..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full bg-gray-800 border border-gray-700 rounded-xl
                   px-4 py-2 text-white text-sm placeholder-gray-500
                   focus:outline-none focus:border-purple-500 transition-colors"
      />

      {/* Game grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-64 overflow-y-auto pr-1">
        {filtered.map(game => (
          <button
            key={game.id}
            type="button"
            onClick={() => onChange(game.name)}
            className={`group relative flex flex-col items-center justify-center
                       gap-2 p-3 rounded-xl border-2 transition-all duration-200
                       cursor-pointer hover:scale-105
                       ${value === game.name
                         ? 'border-purple-500 bg-purple-500/20 shadow-[0_0_12px_rgba(168,85,247,0.4)]'
                         : 'border-gray-700 bg-gray-800/50 hover:border-purple-500/50 hover:bg-gray-700/50'
                       }`}
          >
            {/* Game logo, no tinted background tile — local file, initial
                fallback. The container keeps its size so the grid layout
                stays consistent, but is fully transparent so the logo art
                reads on its own. */}
            <div
              className="w-14 h-14 flex items-center justify-center
                         transition-transform duration-200
                         group-hover:scale-110"
            >
              {game.logo ? (
                <img
                  src={game.logo}
                  alt={game.name}
                  className="w-full h-full object-contain p-1.5"
                  onError={e => {
                    e.target.onerror = null
                    e.target.style.display = 'none'
                    e.target.nextElementSibling.style.display = 'flex'
                  }}
                />
              ) : null}
              {/* Shown when there's no logo, or the file is missing */}
              <span
                className="h-full w-full items-center justify-center text-xl font-black"
                style={{ display: game.logo ? 'none' : 'flex', color: game.color }}
              >
                {game.name.charAt(0)}
              </span>
            </div>

            {/* Game name */}
            <span className={`text-xs font-medium text-center leading-tight
                             ${value === game.name ? 'text-purple-300' : 'text-gray-300'}`}>
              {game.name}
            </span>

            {/* Selected checkmark */}
            {value === game.name && (
              <div className="absolute top-1 right-1 w-4 h-4 rounded-full
                              bg-purple-500 flex items-center justify-center">
                <span className="text-white text-xs">✓</span>
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Selected game display */}
      {value && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl
                        bg-purple-500/10 border border-purple-500/30">
          <span className="text-purple-400 text-sm font-medium">
            Selected :
          </span>
          <span className="text-white text-sm font-bold">{value}</span>
          <button
            type="button"
            onClick={() => onChange('')}
            className="ml-auto text-gray-400 hover:text-red-400 text-xs transition-colors"
          >
            ✕ Clear
          </button>
        </div>
      )}
    </div>
  )
}
