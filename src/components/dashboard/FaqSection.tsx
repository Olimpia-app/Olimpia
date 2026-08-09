import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "O que são Olimpíadas Científicas?",
    answer:
      "São competições educacionais que desafiam estudantes a aprofundarem seus conhecimentos em áreas como Matemática, Ciências, Linguagens, Geografia e muito mais. Vão além da sala de aula: estimulam o raciocínio, a curiosidade e revelam talentos. No Brasil, existem dezenas de olimpíadas reconhecidas pelo MEC e por universidades públicas.",
  },
  {
    question: "Quem pode participar?",
    answer:
      "Depende de cada olimpíada. A maioria é aberta a estudantes do Ensino Fundamental II e Ensino Médio de escolas públicas e privadas. Algumas, como a OBA e o Canguru, aceitam alunos desde o 1º ou 3º ano do Fundamental. Verifique a abrangência de cada olimpíada na aba \"Olimpíadas\".",
  },
  {
    question: "As olimpíadas são gratuitas?",
    answer:
      "A maioria sim — OBMEP, OBA, ONANO, OIM, OLITEF e muitas outras são totalmente gratuitas. Algumas, como o Canguru de Matemática, cobram uma taxa da escola para participação. Na página de cada olimpíada você encontra essa informação.",
  },
  {
    question: "Como a escola se inscreve?",
    answer:
      "Em quase todas as olimpíadas, a inscrição é feita pelo professor ou coordenador no site oficial da competição, utilizando o código MEC/INEP da escola. Em algumas olimpíadas, os alunos podem se inscrever individualmente.",
  },
  {
    question: "Posso participar de mais de uma olimpíada ao mesmo tempo?",
    answer:
      "Sim! Não há nenhuma restrição. Muitos alunos participam de várias olimpíadas simultaneamente. O calendário desta plataforma existe exatamente para ajudar a organizar as datas e evitar conflitos.",
  },
  {
    question: "Olimpíadas ajudam no vestibular?",
    answer:
      "Sim, e muito. Medalhas em olimpíadas reconhecidas são aceitas como critério de acesso em diversas universidades públicas, incluindo USP, UNICAMP, UNESP e outras. Além disso, a preparação para olimpíadas aprofunda conteúdos que caem no ENEM e nos vestibulares.",
  },
  {
    question: "O que a escola ganha ao participar?",
    answer:
      "Além do desenvolvimento dos alunos, a escola pode receber medalhas, certificados, kits educacionais e até premiações em dinheiro (como as distribuídas pela OLITEF). A participação também fortalece a cultura científica e destaca a instituição academicamente.",
  },
];

export function FaqSection() {
  return (
    <section className="space-y-4">
      <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground">
        Perguntas Frequentes
      </h2>
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq, index) => (
            <AccordionItem key={index} value={`item-${index}`} className="border-border">
              <AccordionTrigger className="text-sm font-semibold text-foreground hover:no-underline hover:text-primary transition-colors">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
