"use client";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId, type ReactNode } from "react";

type Item = { id: string; name: string };

function Row({ item, first, last, move, children, off }: { item: Item; first: boolean; last: boolean; move: (by: number) => void; children: ReactNode; off?: boolean }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} data-dragging={isDragging || undefined} data-off={off || undefined}>
      <button type="button" className="handle" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Mover ${item.name}`}><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6 3h3v3H6zM11 3h3v3h-3zM6 8.500h3v3H6zM11 8.500h3v3h-3zM6 14h3v3H6zM11 14h3v3h-3z" /></svg></button>
      {children}
      <span className="nudge"><button type="button" className="btn" disabled={first} onClick={() => move(-1)} aria-label={`Subir ${item.name}`}>↑</button><button type="button" className="btn" disabled={last} onClick={() => move(1)} aria-label={`Bajar ${item.name}`}>↓</button></span>
    </li>
  );
}

/** Se ordena arrastrando con mouse o dedo, con el teclado desde el asa, o con las flechas. */
export function SortableList<T extends Item>({ items, onChange, render, isOff }: { items: T[]; onChange: (items: T[]) => void; render: (item: T, index: number) => ReactNode; isOff?: (item: T) => boolean }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const at = (id: unknown) => items.findIndex((i) => i.id === id);
  const label = (id: unknown) => items[at(id)]?.name ?? "";
  return (
    <DndContext id={useId()} sensors={sensors} collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => { if (over && active.id !== over.id) onChange(arrayMove(items, at(active.id), at(over.id))); }}
      accessibility={{
        screenReaderInstructions: { draggable: "Presiona espacio para tomar el elemento, muévelo con las flechas y presiona espacio para soltarlo. Escape cancela." },
        announcements: {
          onDragStart: ({ active }) => `Tomaste ${label(active.id)}.`,
          onDragOver: ({ active, over }) => (over ? `${label(active.id)} está en la posición ${at(over.id) + 1} de ${items.length}.` : undefined),
          onDragEnd: ({ active, over }) => `${label(active.id)} quedó en la posición ${at(over?.id ?? active.id) + 1}.`,
          onDragCancel: ({ active }) => `Movimiento cancelado. ${label(active.id)} vuelve a su lugar.`,
        },
      }}>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <ol className="sortable">{items.map((item, i) => <Row key={item.id} item={item} first={i === 0} last={i === items.length - 1} off={isOff?.(item)} move={(by) => onChange(arrayMove(items, i, i + by))}>{render(item, i)}</Row>)}</ol>
      </SortableContext>
    </DndContext>
  );
}
