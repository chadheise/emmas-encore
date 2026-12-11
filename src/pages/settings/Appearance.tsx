import { Palette, Sun, Moon, Monitor } from 'lucide-react'
import { useStore } from '../../lib/store'
import { Card, CardTitle, Segmented } from '../../components/ui'
import { Toggle } from '../../components/ui'
import type { ThemePref } from '../../lib/types'

export function Appearance() {
  const { settings, updateSettings } = useStore()
  return (
    <Card>
      <CardTitle icon={Palette}>Appearance</CardTitle>
      <Segmented<ThemePref>
        label="Theme"
        value={settings.theme}
        onChange={(theme) => updateSettings({ theme })}
        options={[
          {
            value: 'light',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Sun className="h-4 w-4" />
                Light
              </span>
            ),
          },
          {
            value: 'dark',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Moon className="h-4 w-4" />
                Dark
              </span>
            ),
          },
          {
            value: 'system',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-4 w-4" />
                Auto
              </span>
            ),
          },
        ]}
      />
      <p className="mt-2 text-sm text-muted">Dark mode is plum and gold, made for checking your diary in a dark auditorium.</p>
      <div className="mt-4">
        <Toggle
          checked={settings.posters !== false}
          onChange={(posters) => updateSettings({ posters })}
          label="Posters on tickets"
          hint="A poster drawn for each show, beside it in the diary and behind its name when you edit it"
        />
      </div>
    </Card>
  )
}
