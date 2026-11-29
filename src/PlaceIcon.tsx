import { BookOpen, Landmark, TrainFront, Trees } from 'lucide-react'
import type { Category } from './model'

export function PlaceIcon({
  category,
  size = 19,
}: {
  category: Category
  size?: number
}) {
  const Icon = {
    Culture: Landmark,
    Parks: Trees,
    Libraries: BookOpen,
    Transit: TrainFront,
  }[category]
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
}
