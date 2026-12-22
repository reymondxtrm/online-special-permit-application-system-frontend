import React, { useState } from "react";
import { Button, Spinner } from "reactstrap";
import { useSelector } from "react-redux";
import axios from "axios";

const DownloadButton = () => {
  const { filter_date_from, filter_date_to, filter_type } = useSelector(
    (state) => state.specialPermitAdmin,
  );
  const [isLoading, setIsLoading] = useState(false);

  const handleDownloadReport = async () => {
    setIsLoading(true);
    try {
      const res = await axios({
        url: "api/admin/get/reports",
        method: "GET",
        params: {
          type: filter_type.value,
          date_from: filter_date_from,
          date_to: filter_date_to,
          format: "docx",
        },
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `SPECIAL PERMIT REPORT ${filter_date_from} - ${filter_date_to}.docx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.log(error);
      window.alert("The report could not be downloaded. Please try again.");
    }
    setIsLoading(false);
  };

  return (
    <Button color="primary" disabled={isLoading} onClick={handleDownloadReport}>
      {isLoading ? (
        <Spinner size="sm" className="me-1" />
      ) : (
        <i className="mdi mdi-file-download me-1"></i>
      )}
      Download Report (.docx)
    </Button>
  );
};

export default DownloadButton;
