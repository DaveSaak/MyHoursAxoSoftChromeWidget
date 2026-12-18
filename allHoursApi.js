function AllHoursApi(
    options
) {
    'use strict';

    var baseName = 'AH API';
    var baseUrl = 'https://api4.allhours.com/api/v1/';
    var tokenUrl = 'https://login.spica.com/connect/token';

    // var baseUrl = 'https://dev-api.allhours.com/api/v1/';
    // var tokenUrl = 'https://dev-auth.allhours.com/connect/token';

    var _this = this;
    _this.options = options;

    _this.setAccessToken = function (accessToken) {
        _this.allHoursAccessToken = accessToken;
    };

    _this.setRefreshToken = function (refreshToken) {
        _this.allHoursRefreshToken = refreshToken;
    };

    _this.getAccessTokenOld = function (email, password) {
        return new Promise(
            function (resolve, reject) {
                // console.info(baseName + ": getting token");

                var loginData = {
                    username: email,
                    grant_type: "password",
                    password: password
                };

                $.ajax({
                    url: baseUrl + "tokens",
                    contentType: "application/json",
                    type: "POST",
                    data: JSON.stringify(loginData),
                    success: function (data) {
                        return resolve(data);
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                        //console.log(data);
                        if (jqXHR.status == 401) {
                            return reject(Error("invalid credentials"));
                        }
                        else if (jqXHR.status == 404) {
                            return reject(Error("invalid All Hours API Address"));
                        }
                        else {
                            return reject(Error("Error while geeting token."));
                        }
                    }
                });
            }
        );
    };

    _this.getAccessToken = function (email, password) {
        return new Promise(
            function (resolve, reject) {
                // console.info(baseName + ": getting token");

                var loginData = {
                    username: email,
                    grant_type: "password",
                    password: password,
                    client_id: "ro_client",
                    scope: "api profile offline_access openid",
                    client_secret: _this.options.platforms.allHours.iisSecret
                };

                // Convert the project to a x-form-urlencoded string
                var urlencoded = Object.keys(loginData).map(key => encodeURIComponent(key) + "=" + encodeURIComponent(loginData[key])).join('&');

                $.ajax({
                    url: tokenUrl,
                    dataType: 'json',
                    processData: false,
                    contentType: 'application/x-www-form-urlencoded',
                    type: "POST",
                    data: urlencoded,
                    success: function (data) {
                        return resolve(data);
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                        if (jqXHR.status == 401) {
                            return reject(Error("invalid credentials"));
                        }
                        else if (jqXHR.status == 404) {
                            return reject(Error("invalid All Hours API Address"));
                        }
                        else {
                            return reject(Error("Error while geeting token."));
                        }
                    }
                });
            }
        );
    };

    _this.refreshAccessToken = function () {
        return new Promise(
            function (resolve, reject) {
                var refreshData = {
                    client_id: "ro_client",
                    client_secret: _this.options.platforms.allHours.iisSecret,
                    grant_type: "refresh_token",
                    refresh_token: _this.options.allHoursRefreshToken,
                }

                var urlencoded = Object.keys(refreshData).map(key => encodeURIComponent(key) + "=" + encodeURIComponent(refreshData[key])).join('&');

                $.ajax({
                    url: tokenUrl,
                    dataType: 'json',
                    processData: false,
                    contentType: 'application/x-www-form-urlencoded',
                    type: "POST",
                    data: urlencoded,
                    success: function (data) {
                        _this.options.allHoursAccessToken = data.access_token;
                        _this.options.allHoursRefreshToken = data.refresh_token;
                        
                        // IMPORTANT: Store as ISO string, not moment's toString()
                        _this.options.allHoursAccessTokenValidTill = moment().add(data.expires_in, 'seconds').toISOString();
                        
                        _this.options.save();

                        return resolve(data);
                    },
                    error: function (data) {
                        console.error(data);
                        return reject(Error());
                    }
                });
            }
        );
    };

    _this.getCurrentUserId = function () {
        let promiseFunction = function (resolve, reject) {
            // console.info(baseName + ": getting logged-in user");
            $.ajax({
                url: baseUrl + "UserInfo",
                headers: {
                    "Authorization": "Bearer " + _this.options.allHoursAccessToken,
                },
                type: "GET",
                success: function (data) {
                    return resolve(data ? data.user_id : "");
                },
                error: function (data) {
                    //console.log(data);
                    return reject(Error());
                }
            });
        }

        return checkTokenAndExecutePromise(promiseFunction);
    };

    _this.getCurrentUserName = function () {
        let promiseFunction = function (resolve, reject) {
            // console.info(baseName + ": getting logged-in user");
            $.ajax({
                url: baseUrl + "UserInfo",
                headers: {
                    "Authorization": "Bearer " + _this.options.allHoursAccessToken,
                },
                type: "GET",
                success: function (data) {
                    return resolve(data ? data.given_name : "");
                },
                error: function (jqXHR, textStatus, errorThrown) {
                    //console.log(data);
                    return reject(Error());
                }
            });
        }
        return checkTokenAndExecutePromise(promiseFunction);
    };

    _this.getAttendance = function (userId, date) {
        date = date.startOf('day');
        let dateString = date.format('YYYY-MM-DD') + 'T00:00:00';

        let promiseFunction = function (resolve, reject) {
            // console.info(baseName + ": getting calculation");


            _this.getUserCalculations(userId, date, date).then(
                function(userCalculation){
                    const workAttendance = userCalculation.DailyCalculations[0].Accruals.find(x => x.Id=="407d91af-458d-426f-a6bc-aa8b009eed92");
                    if (workAttendance) {
                        resolve(workAttendance.Value);
                    } else {
                        resolve(0);
                    }
                }
            )
        };
        return checkTokenAndExecutePromise(promiseFunction);
    }
        
    _this.getCurrentBalance = function (userId) {
        let promiseFunction = function (resolve, reject) {
            let dateString = moment().startOf('day').format('YYYY-MM-DD') + 'T00:00:00';

            // $.ajax({
            //     url: `${baseUrl}UserCalculations/${userId}/balance?dateTime=${dateString}`,
            //     headers: {
            //         "Authorization": "Bearer " + _this.options.allHoursAccessToken,
            //         "X-Timezone-Offset": moment().toDate().getTimezoneOffset()
            //     },
            //     type: "GET",
            //     success: function (data) {
            //         //can contain other dates. filter them out
            //         resolve(data);
            //     },
            //     error: function (data) {
            //         console.error(data);
            //         reject(Error());
            //     }
            // });


            $.ajax({
                url: baseUrl + "presence/" + userId,
                headers: {
                    "Authorization": "Bearer " + _this.options.allHoursAccessToken,
                    "X-Timezone-Offset": moment().toDate().getTimezoneOffset()
                },
                type: "GET",
                success: function (data) {
                    //can contain other dates. filter them out
                    resolve(data);
                },
                error: function (data) {
                    console.error(data);
                    reject(Error());
                }
            });

        }

        return checkTokenAndExecutePromise(promiseFunction);
    }

    _this.startLunchBreak = async function (userId) {

        const url = baseUrl + "/Clockings/Authentic";
        const headers = {
            'Content-Type': 'application/json',
            "Authorization": "Bearer " + _this.options.allHoursAccessToken,
            "X-Timezone-Offset": moment().toDate().getTimezoneOffset()
        };
        const data =
        {
            UserId: userId,
            ClockingDefinitionId: '0085e8de-9b0a-4004-bd36-2252b5ab5aa6',
            Authentic: true,
            Origin: 2
        };
        const response = await fetch(url, {
            headers,
            method: 'POST',
            body: JSON.stringify(data)
        });
        return response;
    }

    _this.addClocking = async function (userId, clockingDefinitionId) {

        const url = baseUrl + "/Clockings/Authentic";
        const headers = {
            'Content-Type': 'application/json',
            "Authorization": "Bearer " + _this.options.allHoursAccessToken,
            "X-Timezone-Offset": moment().toDate().getTimezoneOffset()
        };
        const data =
        {
            UserId: userId,
            ClockingDefinitionId: clockingDefinitionId,
            Authentic: true,
            Origin: 2
        };
        const response = await fetch(url, {
            headers,
            method: 'POST',
            body: JSON.stringify(data)
        });
        return response;
    }

    _this.getUserCalculations = function (userId, dateFrom, dateTo) {
        dateFrom = dateFrom.clone().startOf('day');
        let dateFromString = dateFrom.format('YYYY-MM-DD') + 'T00:00:00';

        dateTo = dateTo.clone().startOf('day');
        let dateToString = dateTo.format('YYYY-MM-DD') + 'T00:00:00';

        let promiseFunction = function (resolve, reject) {
            // console.info(baseName + ": getting calculation");

            $.ajax({
                url: baseUrl + "usercalculations/" + userId +
                    "?dateFrom=" + dateFromString +
                    "&dateTo=" + dateToString,
                headers: {
                    "Authorization": "Bearer " + _this.options.allHoursAccessToken,
                    "X-Timezone-Offset": dateFrom.toDate().getTimezoneOffset()
                },
                type: "GET",
                success: function (data) {
                    //can contain other dates. filter them out
                    resolve(data);
                },
                error: function (data) {
                    console.error(data);
                    reject(Error());
                }
            });

        };
        return checkTokenAndExecutePromise(promiseFunction);
    }

    _this.getUserClockings = function (userId, dateFrom, dateTo) {
        dateFrom = dateFrom.clone().startOf('day');
        let dateFromString = dateFrom.format('YYYY-MM-DD') + 'T00:00:00';

        dateTo = dateTo.clone().startOf('day');
        let dateToString = dateTo.format('YYYY-MM-DD') + 'T00:00:00';

        let promiseFunction = function (resolve, reject) {
            // console.info(baseName + ": getting clockings");

            $.ajax({
                url: baseUrl + "clockings/getclockings" +
                    "?dateFrom=" + dateFromString +
                    "&dateTo=" + dateToString,
                headers: {
                    "Authorization": "Bearer " + _this.options.allHoursAccessToken,
                    "X-Timezone-Offset": dateFrom.toDate().getTimezoneOffset()
                },
                type: "GET",
                success: function (data) {
                    //can contain other dates. filter them out
                    resolve(data);
                },
                error: function (data) {
                    console.error(data);
                    reject(Error());
                }
            });

        };
        return checkTokenAndExecutePromise(promiseFunction);
    }   
    
    _this.getButtonsAndStatus = function () {
        // const date = ;
        // let dateString = date.format('YYYY-MM-DD') + 'T00:00:00';

        let promiseFunction = function (resolve, reject) {
            // console.info(baseName + ": getting calculation");

            $.ajax({
                url: baseUrl + "clocks/web",
                headers: {
                    "Authorization": "Bearer " + _this.options.allHoursAccessToken,
                    "X-Timezone-Offset": moment().startOf('day').toDate().getTimezoneOffset()
                },
                type: "GET",
                success: function (data) {
                    //can contain other dates. filter them out
                    resolve(data);
                },
                error: function (data) {
                    console.error(data);
                    reject(Error());
                }
            });
        };
        return checkTokenAndExecutePromise(promiseFunction);
    }

    // function checkTokenAndExecutePromise(promiseFunction) {
    //     const treshold = 5* 60;
    //     let allHoursTokenIsExpired = moment().isAfter(moment(_this.options.allHoursAccessTokenValidTill).add(-treshold, 'seconds'));
    //     if (allHoursTokenIsExpired) {
    //         var x = await_this.refreshAccessToken();
    //         return new Promise(promiseFunction);
    //     }
    //     else {
    //         return new Promise(promiseFunction);
    //     }
    // }

    function checkTokenAndExecutePromise(promiseFunction) {
    const treshold = 5 * 60;
    
    // Check if token expiry date exists and is valid
    if (!_this.options.allHoursAccessTokenValidTill) {
        console.warn('All Hours token expiry date not set, forcing refresh');
        return _this.refreshAccessToken().then(
            function () {
                return new Promise(promiseFunction);
            }
        );
    }
    
    const tokenExpiryDate = moment(_this.options.allHoursAccessTokenValidTill);
    
    // Validate the parsed date
    if (!tokenExpiryDate.isValid()) {
        console.warn('Invalid All Hours token expiry date, forcing refresh');
        return _this.refreshAccessToken().then(
            function () {
                return new Promise(promiseFunction);
            }
        );
    }
    
    let allHoursTokenIsExpired = moment().isAfter(tokenExpiryDate.add(-treshold, 'seconds'));
    
    if (allHoursTokenIsExpired) {
        return _this.refreshAccessToken().then(
            function () {
                return new Promise(promiseFunction);
            }
        );
    } else {
        return new Promise(promiseFunction);
    }
}


};