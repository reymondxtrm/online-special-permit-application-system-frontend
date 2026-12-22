import React, { useState, useEffect } from "react";
import Select from "react-select";
import { Form, Button, ButtonGroup, Input, Label } from "reactstrap";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import moment from "moment";

// Dates are formatted in local time: toISOString() is UTC and shifts them back a day in PH.
export const getRange = (unit) => ({
  date_from: moment().startOf(unit).format("YYYY-MM-DD"),
  date_to: moment().endOf(unit).format("YYYY-MM-DD"),
});

const PRESETS = [
  { unit: "day", label: "Today" },
  { unit: "week", label: "This week" },
  { unit: "month", label: "This month" },
  { unit: "year", label: "This year" },
];

const Filters = ({ action, updateFilter }) => {
  const dispatch = useDispatch();
  const isFetching = useSelector(
    (state) => state.specialPermitAdmin.getAnalyticsDataIsFetching,
  );
  const [permitTypeOptions, setPermitTypeOptions] = useState([]);
  const [type, setType] = useState({ value: 2, label: "Good Moral" });
  const [range, setRange] = useState(() => getRange("month"));

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios({
          url: "api/admin/get/permit-types",
          method: "GET",
        });
        setPermitTypeOptions(
          response.data.map((option) => ({
            value: option.id,
            label: option.name,
          })),
        );
      } catch (error) {
        console.log(error);
      }
    };
    fetchData();
  }, []);

  const apply = (dates) => {
    const params = { ...dates, type };
    dispatch(action(params));
    dispatch(updateFilter(params));
  };

  return (
    <Form
      className="d-flex flex-wrap align-items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        apply(range);
      }}
    >
      <div style={{ minWidth: 220 }}>
        <Label htmlFor="analytics-type">Permit type</Label>
        <Select
          inputId="analytics-type"
          options={permitTypeOptions}
          onChange={setType}
          value={type}
        />
      </div>
      <ButtonGroup>
        {PRESETS.map(({ unit, label }) => {
          const preset = getRange(unit);
          const active =
            preset.date_from === range.date_from &&
            preset.date_to === range.date_to;
          return (
            <Button
              key={unit}
              type="button"
              color="primary"
              outline={!active}
              aria-pressed={active}
              disabled={isFetching}
              onClick={() => {
                setRange(preset);
                apply(preset);
              }}
            >
              {label}
            </Button>
          );
        })}
      </ButtonGroup>
      {[
        ["date_from", "From"],
        ["date_to", "To"],
      ].map(([name, label]) => (
        <div key={name}>
          <Label htmlFor={`analytics-${name}`}>{label}</Label>
          <Input
            id={`analytics-${name}`}
            type="date"
            required
            value={range[name]}
            onChange={(e) => setRange({ ...range, [name]: e.target.value })}
          />
        </div>
      ))}
      <Button type="submit" color="primary" outline disabled={isFetching}>
        Apply
      </Button>
    </Form>
  );
};

export default Filters;
