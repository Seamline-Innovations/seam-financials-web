/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Pipe, PipeTransform } from '@angular/core';
import { kes, num, relativeDay, shortDate } from '../core/format';

/** "KES 12,345". */
@Pipe({ name: 'kes' })
export class KesPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return kes(value);
  }
}

/** "1,200". */
@Pipe({ name: 'num' })
export class NumPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return num(value);
  }
}

/** "3 Dec 2026". */
@Pipe({ name: 'day' })
export class DayPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return shortDate(value);
  }
}

/** "in 5 days". */
@Pipe({ name: 'fromToday' })
export class FromTodayPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return relativeDay(value);
  }
}
