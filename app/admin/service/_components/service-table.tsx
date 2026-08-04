import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Service {
  id: string;
  service_name: string;
  service_code: string;
  description: string | null;
  duration: number;
  buffer_before_minute: number;
  buffer_after_minute: number;
  price: number;
  created_at: string;
}

interface Props {
  services: Service[];
  currentPage: number;
  totalPages: number;
}

export default function ServiceTable({
  services,
  currentPage,
  totalPages,
}: Readonly<Props>) {
  const isEmpty = services.length === 0;

  if (isEmpty) {
    return (
      <div className="rounded-lg border">
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold">No services yet</h2>

            <p className="max-w-md text-muted-foreground">
              Create your first counselling service so clients can begin booking
              appointments. You can always edit or remove services later.
            </p>
          </div>

          <Button asChild>
            <Link href="/dashboard/service/new">
              Create First Service
            </Link>
          </Button>
        </div>

        <div className="flex items-center justify-center border-t p-4">
          <span className="text-sm text-muted-foreground">
            Page 1 of 1
          </span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="text-md text-center">
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Service Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Buffer Before</TableHead>
              <TableHead>Buffer After</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {services.map((service) => (
              <TableRow key={service.id}>
                <TableCell className="font-medium">
                  {service.service_code}
                </TableCell>

                <TableCell>{service.service_name}</TableCell>

                <TableCell className="max-w-xs truncate">
                  {service.description || "-"}
                </TableCell>

                <TableCell>{service.duration} mins</TableCell>

                <TableCell>
                  {service.buffer_before_minute} mins
                </TableCell>

                <TableCell>
                  {service.buffer_after_minute} mins
                </TableCell>

                <TableCell>
                  RM {service.price.toFixed(2)}
                </TableCell>

                <TableCell>
                  {new Date(service.created_at).toLocaleDateString()}
                </TableCell>

                <TableCell>
                  <div className="flex justify-center gap-2">
                    <Button size="sm" variant="outline">
                      Edit
                    </Button>

                    <Button size="sm" variant="destructive">
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <Button
          asChild
          variant="outline"
          disabled={currentPage === 1}
        >
          <Link href={`?page=${currentPage - 1}`}>
            Previous
          </Link>
        </Button>

        <span className="text-sm text-muted-foreground">
          Page {currentPage} of {totalPages}
        </span>

        <Button
          asChild
          variant="outline"
          disabled={currentPage === totalPages}
        >
          <Link href={`?page=${currentPage + 1}`}>
            Next
          </Link>
        </Button>
      </div>
    </>
  );
}