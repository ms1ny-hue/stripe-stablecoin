import {
  Banknote,
  Blocks,
  CircleDollarSign,
  LockKeyhole,
  Radar,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  STRIPE_SERVICES,
  type StripeServiceStatus,
} from "@/lib/stripe-services";

const phases = [
  ["Fund", CircleDollarSign],
  ["Route", Radar],
  ["Monetize", Banknote],
  ["Operate", Blocks],
  ["Expand", LockKeyhole],
] as const;

export function StripeServiceMap() {
  return (
    <div className="service-map">
      {phases.map(([phase, Icon], index) => (
        <Card className="nexus-card service-phase" key={phase}>
          <CardHeader>
            <div className="service-phase-index num">0{index + 1}</div>
            <div>
              <p className="label">Settlement Layer</p>
              <CardTitle>
                <h2>{phase}</h2>
              </CardTitle>
            </div>
            <Icon aria-hidden="true" />
          </CardHeader>
          <CardContent>
            {STRIPE_SERVICES.filter((service) => service.phase === phase).map(
              (service) => (
                <article className="service-row" key={service.name}>
                  <div>
                    <strong>{service.name}</strong>
                    <p>{service.role}</p>
                  </div>
                  <div>
                    <ServiceStatus status={service.status} />
                    <span>{service.evidence}</span>
                  </div>
                </article>
              ),
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ServiceStatus({ status }: { status: StripeServiceStatus }) {
  return (
    <Badge
      variant="outline"
      className={`service-status ${status.replaceAll(" ", "-")}`}
    >
      {status}
    </Badge>
  );
}
