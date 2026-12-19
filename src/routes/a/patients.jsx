import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/a/patients')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/a/patients"!</div>
}
