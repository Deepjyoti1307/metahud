import { AnimatedFooter } from "@/components/ui/animated-footer";

/**
 * Universal marketing footer: the VengeanceUI animated ASCII-art footer,
 * recolor-tuned to the Steep dark scheme. Lives in its own wrapper so any
 * marketing route (/, features, pricing, about, storefront) can mount the
 * same instance without repeating the color config.
 */
export function UniversalFooter() {
  return (
    <section
      id="footer"
      className="relative h-[70vh] min-h-[520px] w-full overflow-hidden"
    >
      <AnimatedFooter
        headingLines={["Aroma"]}
        leftImage="/animated-footer/hand-left.jpg"
        rightImage="/animated-footer/hand-right.jpg"
        background="#0B0B0C"
        textColor="#EDE5D8"
        charColor="#6e685f"
        hoverColor="#4D2F87"
        hoverCharColor="#0B0B0C"
        columns={64}
        cellSize={22}
        fontSize={20}
      />
    </section>
  );
}
