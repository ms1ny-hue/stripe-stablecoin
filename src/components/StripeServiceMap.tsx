import {
  Banknote,
  Blocks,
  CircleDollarSign,
  LockKeyhole,
  Radar,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  STRIPE_SERVICES,
  type StripeServiceStatus,
} from "@/lib/stripe-services";

const phases = [
  ["Fund", CircleDollarSign, "Buyer money enters the system"],
  ["Route", Radar, "Marketplace identity and economics"],
  ["Monetize", Banknote, "Recurring platform revenue"],
  ["Operate", Blocks, "Risk, state, and reconciliation"],
  ["Expand", LockKeyhole, "Programmable treasury frontier"],
] as const;

export function StripeServiceMap() {
  return (
    <div className="capability-spine">
      {phases.map(([phase, Icon, description], index) => {
        const services = STRIPE_SERVICES.filter(
          (service) => service.phase === phase,
        );
        return (
          <section className="capability-layer" key={phase}>
            <header>
              <span className="capability-index num">0{index + 1}</span>
              <Icon aria-hidden="true" />
              <div>
                <h3>{phase}</h3>
                <p>{description}</p>
              </div>
            </header>
            <div className="capability-services">
              {services.map((service) => (
                <article className="capability-service" key={service.name}>
                  <div>
                    <strong>{service.name}</strong>
                    <ServiceStatus status={service.status} />
                  </div>
                  <p>{service.role}</p>
                  <span>{service.evidence}</span>
                </article>
              ))}
            </div>
          </section>
        );
      })}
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
