export function NextTime() {
  const steps = [
    { n: 1, t: 'WhatsApp Business', d: 'First unlock: approved message templates send automatically.', fee: 'Possible fees: Meta bills business-initiated template messages. Confirm current rates before signing up.' },
    { n: 2, t: 'Viber Business', d: 'A dedicated business account for Viber chats.', fee: 'Possible fees: business accounts are usually paid. Confirm before signing up.' },
    { n: 3, t: 'Telegram bot', d: 'A bot account that can message and take replies.', fee: 'Creating a bot is normally free, but people must start the chat first. Confirm before building.' },
    { n: 4, t: 'Instagram + Facebook', d: 'Instagram professional account and a Facebook Page, DMs through Meta Business Suite.', fee: 'Manual DMs in Business Suite are normally free. Automation may need extra setup. Confirm first.' },
  ]
  return (
    <section className="mt-14">
      <h2 className="font-serif text-2xl sm:text-3xl">Next time: automated sending</h2>
      <p className="text-[14px] text-muted mt-1 max-w-2xl">Today you copy and tap. Next time these could send for you. None of it is connected, and each step needs Berna's one-tap OK first.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(s => (
          <div key={s.n} className="rounded-[24px] bg-surface/80 border border-line p-5 flex flex-col gap-2">
            <div className="font-serif text-3xl text-clay leading-none">{s.n}</div>
            <div className="font-semibold">{s.t}</div>
            <div className="text-[14px] text-muted leading-relaxed">{s.d}</div>
            <div className="text-[12px] rounded-xl bg-warn-tint text-warn-ink p-2.5 leading-snug">{s.fee}</div>
            <div className="mt-auto pt-1 text-[12px] font-semibold text-clay">Needs Berna's one-tap OK</div>
          </div>
        ))}
      </div>
    </section>
  )
}
