import { IconPlus, IconX } from "@tabler/icons-react"
import { useState } from "react"

import { QueryView } from "@/components/query-view"
import { Button } from "@/components/ui/button"
import { FieldError, FieldLegend, FieldSet } from "@/components/ui/field"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useUserOptions,
  type UserAssignment,
  type UserInput,
  type UserOptions,
} from "@/lib/users"

/** Lee las filas del formulario. Una sucursal vacía significa todas. */
export function readAssignments(data: FormData): UserInput["assignments"] {
  const branches = data.getAll("branch_id")
  return data.getAll("role_id").map((role, index) => ({
    role_id: String(role),
    branch_id: String(branches[index]) || null,
  }))
}

type Row = { key: number; role: string; branch: string }

function Rows({
  options,
  current,
  invalid,
}: {
  options: UserOptions
  current: UserAssignment[]
  invalid: boolean
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    current.length > 0
      ? current.map((item, key) => ({
          key,
          role: item.role_id,
          branch: item.branch_id ?? "",
        }))
      : [{ key: 0, role: "", branch: "" }]
  )

  function branchesFor(role: string) {
    const option = options.roles.find((item) => item.id === role)
    const branches = options.branches.filter(
      (branch) => !option || option.branch_ids.includes(branch.id)
    )
    return [
      ...(!option || option.all_branches
        ? [{ id: "", name: "Todas las sucursales" }]
        : []),
      ...branches,
    ]
  }

  const change = (key: number, next: Partial<Row>) =>
    setRows(rows.map((row) => (row.key === key ? { ...row, ...next } : row)))

  return (
    <>
      <ul className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const branches = branchesFor(row.role)
          // Una sucursal desactivada ya no se ofrece, pero se conserva.
          const saved = current.find((item) => item.branch_id === row.branch)
          if (saved && !branches.some((branch) => branch.id === row.branch)) {
            branches.push({ id: row.branch, name: saved.branch_name ?? "" })
          }
          return (
            <li key={row.key} className="flex items-center gap-2">
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <NativeSelect
                  id={index === 0 ? "assignments" : undefined}
                  name="role_id"
                  aria-label={`Rol ${index + 1}`}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? "assignments-error" : undefined}
                  className="w-full"
                  value={row.role}
                  onChange={(event) => {
                    const role = event.target.value
                    const allowed = branchesFor(role)
                    change(row.key, {
                      role,
                      branch: allowed.some((item) => item.id === row.branch)
                        ? row.branch
                        : (allowed[0]?.id ?? ""),
                    })
                  }}
                >
                  <NativeSelectOption value="" disabled>
                    Elige un rol
                  </NativeSelectOption>
                  {options.roles.map((role) => (
                    <NativeSelectOption key={role.id} value={role.id}>
                      {role.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <NativeSelect
                  name="branch_id"
                  aria-label={`Sucursal del rol ${index + 1}`}
                  className="w-full"
                  value={row.branch}
                  onChange={(event) =>
                    change(row.key, { branch: event.target.value })
                  }
                >
                  {branches.map((branch) => (
                    <NativeSelectOption key={branch.id} value={branch.id}>
                      {branch.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              {rows.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Quitar rol ${index + 1}`}
                  onClick={() =>
                    setRows(rows.filter((item) => item.key !== row.key))
                  }
                >
                  <IconX />
                </Button>
              )}
            </li>
          )
        })}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() =>
          setRows([
            ...rows,
            {
              key: Math.max(...rows.map((row) => row.key)) + 1,
              role: "",
              branch: "",
            },
          ])
        }
      >
        <IconPlus data-icon="inline-start" />
        Agregar otro rol
      </Button>
    </>
  )
}

/** Uno o varios roles, cada uno en una sucursal o en todas. */
export function AssignmentsField({
  current = [],
  error,
}: {
  current?: UserAssignment[]
  error?: string
}) {
  const options = useUserOptions()

  return (
    <FieldSet className="gap-3">
      <FieldLegend variant="label">
        Roles <span className="text-destructive">*</span>
      </FieldLegend>
      <QueryView
        query={options}
        name="los roles"
        loading={<Skeleton className="h-9" />}
      >
        {(data) => <Rows options={data} current={current} invalid={!!error} />}
      </QueryView>
      <FieldError id="assignments-error">{error}</FieldError>
    </FieldSet>
  )
}
