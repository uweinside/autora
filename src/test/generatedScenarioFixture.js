export function generatedScenarioFixture(keys = ['s1'], industry = 'Energy & Utilities') {
  let meetingIndex = 0;
  const emailBody = `Hi team,

The initial site review gives us a workable starting point, but the access arrangements need resolving before we recommend a preferred option. The existing service entrance could support the first survey without interrupting daily operations. However, the alternative entrance would require a separate access window and additional supervision, which would add time to an already tight review schedule.

For this evaluation, we have allowed two survey days and a small contingency for follow-up questions. Keeping the existing entrance avoids using that contingency immediately. The trade-off is that deliveries would need to remain outside the survey window. That is manageable if we agree the timetable before inviting further work, rather than asking everyone to accommodate changes at short notice.

Please review the two access options and confirm which assumptions still need checking by 14:00 on Day 5. We should capture any unresolved constraints alongside the recommendation, including their effect on timing and the person responsible for resolving them. I will consolidate the responses into the decision summary and flag anything that could prevent us moving to the next evaluation stage.

Thanks for helping turn the initial findings into a clear, practical recommendation.`;
  const meetingBody = `We need to agree which site access option should move forward and what evidence is still required before the recommendation is ready. The earlier access review identified a scheduling conflict between survey work and routine deliveries. This session should resolve that conflict rather than repeat the initial findings.

Agenda:
- Compare the existing entrance with the alternative access window, including disruption and supervision needs.
- Test whether the two-day survey allowance remains credible and identify where contingency might be needed.
- Agree the preferred option, any conditions attached to it, and the remaining questions.

Before the meeting, review the access options described in the earlier correspondence and bring any constraints that change the timing assumptions. No separate presentation is needed.

We should leave with one agreed recommendation, named responsibilities for the outstanding checks, and deadlines that support the Day 7 handover. I will circulate the decision summary afterwards so the next review starts from the same assumptions.`;
  return {
    id: `ai-${'a'.repeat(32)}`,
    industry,
    title: 'Power-station site evaluation',
    description: 'A fictional week evaluating existing power-station sites for datacenters.',
    stakeholders: keys.map((key, index) => ({ key, role: ['Programme lead', 'Commercial lead', 'Site lead'][index] })),
    week: Array.from({ length: 7 }, (_, day) => ({
      emails: Array.from({ length: 2 }, (_, index) => {
        const number = day * 2 + index + 1;
        const sourceRef = `AI-MAIL-${String(number).padStart(2, '0')}`;
        return {
          sourceRef,
          subject: `${industry} | Site evaluation ${number}`,
          body: emailBody,
          senderKey: keys[(number - 1) % keys.length],
          relatedSourceRefs: number > 2 ? ['AI-MAIL-01'] : [],
        };
      }),
      meetings: day % 2 === 0 ? [{
        sourceRef: `AI-MTG-${String(++meetingIndex).padStart(2, '0')}`,
        subject: `${industry} | Site checkpoint ${meetingIndex}`,
        body: meetingBody,
        senderKey: keys[(day + 2) % keys.length],
        relatedSourceRefs: ['AI-MAIL-01'],
        startTime: '09:00',
        endTime: '09:30',
      }] : [],
    })),
  };
}
