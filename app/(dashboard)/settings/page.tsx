'use client'

import { useKeycloak } from '@/lib/keycloak/context'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { LogOut, Mail, User, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'

export default function ProfileSettingsPage() {
  const router = useRouter()
  const { user: kcUser, logout: kcLogout, isAuthenticated: kcAuthenticated, isAdmin } = useKeycloak()
  
  const [profile, setProfile] = useState<{
    id: string
    email: string
    name: string
    role: string
  } | null>(null)

  useEffect(() => {
    const fetchProfile = async () => {
      if (kcAuthenticated && kcUser) {
        setProfile({
          id: kcUser.keycloakId || 'Unknown',
          email: kcUser.email || '',
          name: kcUser.name || 'Keycloak User',
          role: isAdmin ? 'Admin' : 'Member',
        })
      } else {
        setProfile(null)
      }
    }

    fetchProfile()
  }, [kcAuthenticated, kcUser, isAdmin])

  const handleLogout = async () => {
    await kcLogout()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Admin Profile</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>
              Manage your personal settings and profile status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile ? (
              <div className="space-y-6">
                <div className="flex items-center gap-x-6">
                  <Avatar className="h-24 w-24 border-2 border-primary/10">
                    <AvatarImage src={kcUser?.picture || ''} />
                    <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                      {profile.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-2xl font-medium">{profile.name}</h3>
                    <p className="text-muted-foreground flex items-center gap-2 mt-1">
                      <Mail className="h-4 w-4" /> {profile.email}
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-sm">
                      <ShieldCheck className="h-4 w-4 text-emerald-500" />
                      <span className="font-semibold uppercase tracking-wider text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">
                        {profile.role}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t mt-6 flex justify-end">
                  <Button variant="destructive" onClick={handleLogout} className="flex gap-2 items-center">
                    <LogOut className="h-4 w-4" />
                    Sign Out Everywhere
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-full bg-muted"></div>
                  <div className="space-y-2">
                    <div className="h-6 w-48 bg-muted rounded"></div>
                    <div className="h-4 w-32 bg-muted rounded"></div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
