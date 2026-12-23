import React from 'react';
import { goTo } from '../router.js';
import { Pestanyes } from './ui.jsx';

const T = [['classificacio', 'Taula'], ['calendari', 'Calendari'], ['rivals', 'Rivals']];
export default function LligaTabs({ on }) {
  return <Pestanyes label="La lliga" items={T} value={on} onChange={id => goTo('/' + id)} className="mb-7 -mt-2"/>;
}
