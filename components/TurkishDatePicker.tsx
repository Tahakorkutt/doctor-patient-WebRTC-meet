'use client';

import { tr } from 'date-fns/locale/tr';
import ReactDatePicker, { ReactDatePickerProps } from 'react-datepicker';
import { registerLocale } from 'react-datepicker';

registerLocale('tr', tr);

type TurkishDatePickerProps = Omit<ReactDatePickerProps, 'locale'>;

const TurkishDatePicker = (props: TurkishDatePickerProps) => {
  return (
    <ReactDatePicker
      locale="tr"
      timeCaption="Saat"
      dateFormat="d MMMM yyyy HH:mm"
      {...props}
    />
  );
};

export default TurkishDatePicker;
