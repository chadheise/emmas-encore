import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PageHeader } from '../components/ui'
import { APP_NAME, TAGLINE } from '../components/Logo'
import { Appearance } from './settings/Appearance'
import { SyncCard } from './settings/SyncCard'
import { DataCard } from './settings/DataCard'
import { ManageCard } from './settings/ManageCard'
import { InstallCard } from './settings/InstallCard'

export function Settings() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  return (
    <div className="curtain-in mx-auto max-w-3xl space-y-5">
      <PageHeader kicker="Settings" title="Backstage" />
      <Appearance />
      <SyncCard />
      <DataCard />
      <ManageCard />
      <InstallCard />
      <p className="pt-2 text-center text-xs text-muted">
        <Link to="/">{APP_NAME}</Link> · {TAGLINE} · made with 💗 for Emma
      </p>
    </div>
  )
}
