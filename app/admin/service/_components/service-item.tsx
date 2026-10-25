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

  service_mode?: ServiceMode[];
}

interface ServiceItemProps {
  service: Service;
}

export default function ServiceItem({ service }: Readonly<ServiceItemProps>) {
  const activeModes =
    service.service_mode?.filter((mode) => mode.is_active) ?? [];

  return (
    <article className="flex flex-col justify-between rounded-lg border bg-background p-5 transition-colors hover:bg-muted/20">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold text-foreground">
                {service.service_name}
              </h2>
              <Badge variant="outline">
                {service.service_code}
              </Badge>
            </div>

            {service.description && (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {service.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ServiceStatus
              isActive={service.is_active}
              serviceId={service.id}
              serviceName={service.service_name}
            />
            <EditService service={service} />
            <DeleteServiceDialog
              serviceId={service.id}
              serviceName={service.service_name}
            />
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-2 border-t pt-3">
          <div className="min-w-0">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Duration
            </dt>
            <dd className="mt-1 truncate text-sm font-medium">
              {service.duration} min
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Price
            </dt>
            <dd className="mt-1 truncate text-sm font-medium">
              RM {Number(service.price).toFixed(2)}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Mode
            </dt>
            <dd className="mt-1 flex flex-wrap gap-1 items-start">
              {activeModes.length > 0 ? (
                activeModes.map((mode) => (
                  <Badge key={mode.id} variant="outline">
                    {mode.service_method === "PHYSICAL" ? "Physical" : "Online"}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-muted-foreground">
                  No active mode
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-dashed">
        <span>
          Buffers: {service.buffer_before_minute}m before / {service.buffer_after_minute}m after
        </span>
      </div>
    </article>
  );
}
