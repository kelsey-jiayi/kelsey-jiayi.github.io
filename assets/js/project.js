// A page of projects from one job.
import { $, $$, mirror, startRing } from './base.js';

// The ring stays off the demos, so the mirror only needs their paper.
$$('.demo').forEach((demo) => { demo.dataset.under = 'yes'; });
mirror.add($('.projects'));
mirror.add($('.ending'));
startRing();
