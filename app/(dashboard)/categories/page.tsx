import { createClient } from '@/lib/supabase/server'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { CategoryForm } from './category-form'
import { DeleteCategoryButton } from './delete-button'

import { Badge } from '@/components/ui/badge'
import { getSession } from '@/lib/auth/session'
import { Shield, ShieldAlert, FileText } from 'lucide-react'

export default async function CategoriesPage() {
  const { profile } = await getSession()
  const isAdmin = profile?.role === 'admin'

  const supabase = await createClient()
  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .order('name')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Categories</h1>
          <p className="text-muted-foreground">Manage product groupings and governance policies.</p>
        </div>
        {isAdmin && <CategoryForm />}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Categories</CardTitle>
          <CardDescription>
            Categories define how items are accessed and governed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Policy</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead className="w-[80px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories?.map((category) => (
                <TableRow key={category.id}>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold">{category.name}</span>
                      {category.description && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <FileText className="h-3 w-3" /> {category.description}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {category.governance_type === 'admin_approval' ? (
                        <Badge variant="outline" className="border-amber-500/50 bg-amber-50 text-amber-700 gap-1.5 px-2">
                          <ShieldAlert className="h-3.5 w-3.5" /> Admin Approval
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1.5 px-2">
                          <Shield className="h-3.5 w-3.5" /> Direct Access
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {format(new Date(category.created_at), 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell className="text-right">
                    {isAdmin && <DeleteCategoryButton id={category.id} name={category.name} />}
                  </TableCell>
                </TableRow>
              ))}
              {categories?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                    No categories found. Add one to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
