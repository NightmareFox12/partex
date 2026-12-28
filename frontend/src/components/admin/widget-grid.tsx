import { useState, type ReactNode } from "react"
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable"
import { IconGripVertical } from "@tabler/icons-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"

// Los anchos descuentan el gap-4; "grow" evita huecos al mezclar tamaños.
const SIZES = {
  sm: "basis-full sm:basis-[calc(50%-0.5rem)] xl:basis-[calc(25%-0.75rem)]",
  md: "basis-full lg:basis-[calc(50%-0.5rem)]",
  lg: "basis-full",
}

export type Widget = {
  id: string
  title: string
  size: keyof typeof SIZES
  content: ReactNode
}

// Con puntero solo cuenta lo que está debajo: soltar fuera de la zona cancela.
// Con teclado no hay puntero y se usa el widget más cercano.
const detectCollision: CollisionDetection = (args) => {
  return args.pointerCoordinates ? pointerWithin(args) : closestCenter(args)
}

function SortableWidget({ widget }: { widget: Widget }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    isDragging,
    isOver,
  } = useSortable({
    id: widget.id,
    attributes: { roleDescription: "widget movible" },
  })

  return (
    <div
      ref={setNodeRef}
      data-widget={widget.id}
      className={cn(
        "relative min-w-0 grow rounded-xl *:data-[slot=card]:h-full",
        SIZES[widget.size],
        isDragging && "opacity-40",
        isOver && !isDragging && "ring-2 ring-primary"
      )}
    >
      {widget.content}
      <Button
        ref={setActivatorNodeRef}
        variant="ghost"
        size="icon-xs"
        className="absolute inset-e-1 top-1 cursor-grab touch-none text-muted-foreground"
        {...attributes}
        {...listeners}
        aria-label={`Mover ${widget.title}`}
        title="Arrastra para mover"
      >
        <IconGripVertical />
      </Button>
    </div>
  )
}

export function WidgetGrid({
  widgets,
  onReorder,
}: {
  widgets: Widget[]
  onReorder: (ids: string[]) => void
}) {
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )
  const ids = widgets.map((widget) => widget.id)
  const titleOf = (id?: UniqueIdentifier) =>
    widgets.find((widget) => widget.id === id)?.title ?? ""

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null)
    if (!over || over.id === active.id) return
    onReorder(
      arrayMove(
        ids,
        ids.indexOf(String(active.id)),
        ids.indexOf(String(over.id))
      )
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detectCollision}
      onDragStart={({ active }) => setActiveId(active.id)}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Pulsa Espacio para tomar el widget, las flechas para moverlo, Espacio para soltarlo o Escape para cancelar.",
        },
        announcements: {
          onDragStart: ({ active }) => `Tomaste ${titleOf(active.id)}.`,
          onDragOver: ({ active, over }) =>
            over
              ? `${titleOf(active.id)} está sobre ${titleOf(over.id)}.`
              : undefined,
          onDragEnd: ({ active, over }) =>
            over
              ? `${titleOf(active.id)} quedó en el lugar de ${titleOf(over.id)}.`
              : `${titleOf(active.id)} volvió a su lugar.`,
          onDragCancel: ({ active }) =>
            `Movimiento cancelado. ${titleOf(active.id)} volvió a su lugar.`,
        },
      }}
    >
      {/* Sin estrategia: los tamaños varían, así que se reordena al soltar. */}
      <SortableContext items={ids} strategy={() => null}>
        <div className="flex flex-wrap gap-4">
          {widgets.map((widget) => (
            <SortableWidget key={widget.id} widget={widget} />
          ))}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={null}>
        {activeId !== null && (
          <div className="flex h-full cursor-grabbing items-start justify-between rounded-xl border bg-card/80 p-4 font-heading font-medium text-card-foreground shadow-lg">
            {titleOf(activeId)}
            <IconGripVertical className="size-4" />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
