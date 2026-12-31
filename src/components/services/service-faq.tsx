import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export function ServiceFaq({
  faqs,
}: {
  faqs: { question: string; answer: string }[];
}) {
  return (
    <Accordion
      type="single"
      collapsible
      className="rounded-[var(--radius-lg)] border border-line bg-white px-5"
    >
      {faqs.map((faq, i) => (
        <AccordionItem key={faq.question} value={`svc-faq-${i}`}>
          <AccordionTrigger>{faq.question}</AccordionTrigger>
          <AccordionContent>{faq.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
