import Badge from "@/components/badge";
import ServiceStatus from "./service-status";
import EditService from "./edit-service";
import DeleteServiceDialog from "./delete-service";

interface ServiceMode {
  id: string;
  service_method: "PHYSICAL" | "ONLINE";
  is_active: boolean;
}

interface Service {
  id: string;
  service_name: string;
  service_code: string;
  description: string | null;
  duration: number;
  buffer_before_minute: number;
  buffer_after_minute: number;
  price: number;
  is_active: boolean;
  created_at: string;

  service_mode: ServiceMode[];
}

interface ServiceItemProps {
  service: Service;
}

export default function ServiceItem({ service }: Readonly<ServiceItemProps>) {
  const activeModes = service.service_mode.filter((mode) => mode.is_active);

  return (
    <article className="flex flex-col rounded-lg border bg-background p-4 transition-colors hover:bg-muted/30">
      <div className="flex items-start justify-between">
        <h2 className="truncate text-base font-semibold">
          {service.service_name}
        </h2>
        <div className="flex gap-3">
          <ServiceStatus isActive={service.is_active} serviceId={service.id}/>
          <EditService service={service}/>
          <DeleteServiceDialog serviceId={service.id} serviceName={service.service_name}/>
        </div>
      </div>

      <dl className="mt-3 flex gap-10 border-t-2 pt-3">
        <div className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Duration
          </dt>

          <dd className="mt-1 truncate font-medium">{service.duration} min</dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Price
          </dt>

          <dd className="mt-1 truncate font-medium">
            RM {Number(service.price).toFixed(2)}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Mode
          </dt>

          <dd className="mt-1 flex gap-1 items-start">
            {activeModes.length > 0 ? (
              activeModes.map((mode) => (
                <Badge key={mode.id} variant="outline">
                  {mode.service_method === "PHYSICAL" ? "Physical" : "Online"}
                </Badge>
              ))
            ) : (
              <span className="text-sm text-muted-foreground">
                No active mode
              </span>
            )}
          </dd>
        </div>
      </dl>
    </article>
  );
}
