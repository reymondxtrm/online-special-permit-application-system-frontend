import React, { useState, useEffect } from "react";
import Select from "react-select";
import { Form, Col, Button, InputGroup, Label } from "reactstrap";
import * as Yup from "yup";
import { useFormik } from "formik";
import BasicInputField from "components/Forms/BasicInputField";
import { useDispatch } from "react-redux";
import axios from "axios";

const ALL_PERMITS = { value: null, label: "All Permits" };

const Filter = ({ action, updateFilter }) => {
  const dispatch = useDispatch();
  const [permitTypeOptions, setPermitTypeOptions] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios({
          url: "api/admin/get/permit-types",
          method: "GET",
        });
        if (response) {
          const options = response.data.map((option) => ({
            value: option.id,
            label: option.name,
          }));
          // null value: axios omits the param, backend then returns every permit type
          setPermitTypeOptions([ALL_PERMITS, ...options]);
        }
      } catch (error) {
        console.log(error);
      }
    };
    fetchData();
  }, []);

  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const date_from = startOfMonth.toISOString().split("T")[0];
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const date_to = endOfMonth.toISOString().split("T")[0];

  // Load the report for all permits on first render instead of waiting for a search.
  useEffect(() => {
    const values = { date_from, date_to, type: ALL_PERMITS };
    dispatch(action(values));
    dispatch(updateFilter(values));
  }, []);

  const validation = useFormik({
    enableReinitialize: true,
    initialValues: {
      date_from: date_from || "",
      date_to: date_to || "",
      type: ALL_PERMITS,
    },
    validationSchema: Yup.object({
      date_from: Yup.string().notRequired(),
      date_to: Yup.string().notRequired(),
    }),
    onSubmit: (values) => {
      dispatch(action(values));
      dispatch(updateFilter(values));
    },
  });

  return (
    <Form
      className="row row-cols-lg-auto g-3"
      onSubmit={(e) => {
        e.preventDefault();
        validation.handleSubmit();
        return false;
      }}
    >
      <div className="d-flex gap-2">
        <BasicInputField
          type={"date"}
          label={"Date From:"}
          touched={validation.touched.date_from}
          errors={validation.errors.date_from}
          name={"date_from"}
          validation={validation}
          placeholder={""}
          value={validation.values.date_from}
        />
        <BasicInputField
          type={"date"}
          label={"Date To:"}
          touched={validation.touched.date_to}
          errors={validation.errors.date_to}
          name={"date_to"}
          validation={validation}
          placeholder={""}
          value={validation.values.date_to}
        />

        <InputGroup className="d-flex flex-column" style={{ width: "180px" }}>
          <Label>Permit Type</Label>
          <Select
            options={permitTypeOptions}
            onChange={(e) => validation.setFieldValue("type", e)}
            value={validation.values.type}
            menuPortalTarget={document.body}
            styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
          />
        </InputGroup>
      </div>

      <Col>
        <label style={{ color: "#f8f8fb" }}>*</label>
        <br />
        <Button
          onClick={() => {
            validation.handleSubmit();
          }}
        >
          <i className="mdi mdi-magnify"></i>
        </Button>
      </Col>
    </Form>
  );
};

export default Filter;
