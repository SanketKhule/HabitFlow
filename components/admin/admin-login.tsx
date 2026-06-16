"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { ShieldCheckIcon } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type AdminLoginForm = {
  email: string
  password: string
}

export function AdminLogin() {
  const router = useRouter()
  const [form, setForm] = React.useState<AdminLoginForm>({
    email: "admin",
    password: "",
  })
  const [errors, setErrors] = React.useState<Partial<AdminLoginForm>>({})
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  function validate() {
    const nextErrors: Partial<AdminLoginForm> = {}
    const identifier = form.email.trim().toLowerCase()

    if (
      identifier !== "admin" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)
    ) {
      nextErrors.email = "Enter admin or a valid admin email."
    }

    if (form.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters."
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!validate()) {
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const body = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(body.error ?? body.errors?.email ?? "Admin login failed.")
      }

      toast.success("Admin login successful.")
      router.replace("/admin/dashboard")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Admin login failed.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Card>
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheckIcon />
            </div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle>Admin Login</CardTitle>
                <CardDescription>
                  Sign in to view all users, tasks, and activity.
                </CardDescription>
              </div>
              <Badge variant="secondary">Admin</Badge>
            </div>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent>
              <FieldGroup>
                <Field data-invalid={errors.email ? true : undefined}>
                  <FieldLabel htmlFor="admin-email">Admin ID or email</FieldLabel>
                  <Input
                    id="admin-email"
                    type="text"
                    value={form.email}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                    aria-invalid={errors.email ? true : undefined}
                    autoComplete="username"
                  />
                  <FieldDescription>
                    Use admin or sanketkhule@gmail.com.
                  </FieldDescription>
                  <FieldError>{errors.email}</FieldError>
                </Field>

                <Field data-invalid={errors.password ? true : undefined}>
                  <FieldLabel htmlFor="admin-password">Password</FieldLabel>
                  <Input
                    id="admin-password"
                    type="password"
                    value={form.password}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                    aria-invalid={errors.password ? true : undefined}
                    autoComplete="current-password"
                  />
                  <FieldError>{errors.password}</FieldError>
                </Field>
              </FieldGroup>
            </CardContent>
            <CardFooter className="justify-end">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Checking..." : "Login"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </motion.div>
    </main>
  )
}
