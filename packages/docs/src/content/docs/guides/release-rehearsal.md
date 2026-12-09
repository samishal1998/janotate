---
title: Rehearse a canary release
---
Use this review to decide what a delivery system should do when a canary fails or stays quiet. It describes a fictional service and runs entirely in Janotate. Opening it does not deploy infrastructure.

[Download the review JSON](../../examples/release-rehearsal.json), then run these commands from your project:

```sh
janotate review preview release-rehearsal.json --json
janotate review open release-rehearsal.json --json
```

Open the returned URL. Under **From commit to a canary candidate**, play **Passing checks** to see the build and contract jobs join at a single digest. Switch to **Contract failure** to see why a green image build cannot promote a revision on its own.

Under **Canary traffic and recovery**, compare three outcomes for the same 95/5 split:

| Variant | Sample in five minutes | Outcome in this example |
| --- | --- | --- |
| Healthy window | 1 error in 240 requests | Promote the recorded digest and observe it under full load |
| Error budget breached | 5 errors in 250 requests | Restore the stable route, verify recovery and retain the failed window |
| Low traffic | 0 errors in 40 requests | Keep sampling. At fifteen minutes, ask the release owner |

<img alt="The low-traffic walkthrough highlights the side loop from holding at five percent back to candidate metrics, with a separate fifteen-minute exit to the release owner." src="../../examples/release-rehearsal-loop.png" />

The example requires at least 200 candidate requests before interpreting the error rate. These numbers are rehearsal inputs. Set the volume, window and threshold to match the service you are reviewing.

Select **Low traffic**, then choose **hold → owner · 15 min elapsed** in **Connection**. Leave a comment about the timeout. That thread belongs to the low-traffic edge even when another variant is displayed. Use the decision to record who owns the timeout and the final plan to review the rehearsal deliverables.

### Adapt the flow

Give nodes stable IDs across variants. A connection such as `gate -->|healthy| promote` displays its condition on the canvas. Its walkthrough target is `edge:gate->promote`, so you can edit the caption without changing its anchor. Write a separate sequence of targets for each variant. The guide, playback controls and optional narration all use those steps.
